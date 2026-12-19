#!/usr/bin/env python3
"""T-152 — MobileCLIP-S1 image-tower LoRA fine-tune on flywheel crops (remote T4).

Anay's unlock (2026-12-19): "no need to freeze MobileCLIP — retrain it to make
it better." Every encoder-bound dimension (style register 0.526→NO-GO, sheen
NO-GO, fabric 0.679 classical patch, pair-head street 0.749) died on frozen
MobileCLIP-S1 embeddings. This script fine-tunes the IMAGE tower with LoRA
(Option B: rank-8 adapters on the FastViT attention projections — base weights
intact, mergeable into the same fp32 ONNX, zero runtime change) using the
flywheel's GT-labeled worn crops, and validates against the exact gates that
failed on the frozen encoder.

Data: HF `detection-datasets/fashionpedia` train stream (worn street looks,
GT category names) — streamed, capped at MAX_IMAGES; garment crops per image
= one "outfit". Labels:
  - slot: GT category name → 6-slot taxonomy (GT_SLOT_MAP, same as T-104)
  - style register: outfit-level deterministic rule table over GT category
    names (simplified from T-113 `fpi_register_probe_prep.py` — the stream
    has no tagger material/colors fields): evening, workwear, athleisure,
    heritage, street, boho, minimal; unmatched = "__none__" negatives.

Training: LoRA (rank 8, alpha 16) on attention qkv/proj linears of the image
tower + two auxiliary heads (slot 6-way, register 7-way) on the 512-d pooled
features. Only LoRA params + heads train; everything else frozen.

Gates (printed + artifact uploaded to ml/artifacts/mobileclip_lora_eval.json):
  1. REGISTER (the unlock): outfit-level mean embeddings → 5-fold OvR logistic
     AUC on held-out outfits; GO = fine-tuned mean AUC >= 0.65 AND within-group
     lift > 0.03 AND improvement over frozen baseline >= +0.05.
  2. SLOT RETENTION: fine-tuned slot-head val accuracy >= frozen linear-probe
     val accuracy − 0.02 (no forgetting the shipped job).
  3. On GO: LoRA merged into base weights, fp32 ONNX exported (same 512-d
     interface); upload/download for the next vision release. On NO-GO: eval
     artifact persisted as a documented negative, nothing ships.

Run (heavy remote compute — Colab T4 only):

    colab run --gpu T4 --keep --session coco-t152-mobileclip --timeout 10800 \
      --env GH_TOKEN=$(gh auth token) \
      ml/experiments/mobileclip_lora_finetune.py

Session-death-safe: progress prints each N steps; eval blob printed as
EVAL_B64 and uploaded via the GitHub contents API on success AND crash.
"""
from __future__ import annotations

import base64
import json
import math
import os
import signal
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

os.environ.setdefault("HF_HUB_DOWNLOAD_TIMEOUT", "30")
os.environ.setdefault("HF_HUB_ETAG_TIMEOUT", "30")

SEED = 20261219
MAX_IMAGES = 2100  # safe cap: HF stream hangs at the ~2150 shard boundary (observed twice)
MAX_CROPS = 9000
MIN_CROP_PX = 24
IMG_SIZE = 256
BATCH = 32
EPOCHS = 1
LR_LORA = 1e-4
LR_HEAD = 1e-3
LORA_RANK = 8
LORA_ALPHA = 16
REG_LOSS_W = 0.5
MIN_PER_CLASS = 20
SLOTS = ["top", "bottom", "dress", "outerwear", "shoes", "accessory"]
REGISTERS = ["evening", "workwear", "athleisure", "heritage", "street", "boho", "minimal"]

GT_SLOT_MAP = {
    "shirt, blouse": "top", "top, t-shirt, sweatshirt": "top", "sweater": "top",
    "cardigan": "top",
    "jacket": "outerwear", "vest": "outerwear", "coat": "outerwear", "cape": "outerwear",
    "pants": "bottom", "shorts": "bottom", "skirt": "bottom",
    "dress, jumpsuit": "dress", "dress": "dress", "jumpsuit": "dress",
    "shoe": "shoes",
    "bag, wallet": "accessory", "belt": "accessory", "glasses": "accessory",
    "hat": "accessory", "headband, head covering, hair accessory": "accessory",
    "tie": "accessory", "glove": "accessory", "watch": "accessory",
    "scarf": "accessory", "umbrella": "accessory",
    "tights, stockings": "bottom", "sock": "accessory", "leg warmer": "accessory",
}

RULE_TABLE = (
    "GT-category-only adaptation of T-113 fpi_register_probe_prep rules (no tagger fields on stream): "
    "1 evening — dress/jumpsuit and no t-shirt/top; "
    "2 workwear — tie, or shirt+bottom+(jacket|coat|vest|belt); "
    "3 athleisure — (tights/stockings or shorts) + (top, t-shirt, sweatshirt) and no outerwear; "
    "4 heritage — outerwear (coat/jacket) + shirt + (sweater/cardigan or pants); "
    "5 street — t-shirt/top + outerwear; "
    "6 boho — (dress|skirt) + hat; "
    "7 minimal — <=3 garments, no outerwear/accessory; first match wins, unmatched = __none__"
)


def log(msg: str) -> None:
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)


def pip_install() -> None:
    pkgs = ["-q", "open-clip-torch", "datasets", "scikit-learn", "pillow", "onnx"]
    log("pip " + " ".join(pkgs))
    subprocess.run([sys.executable, "-m", "pip", "install", *pkgs], check=True)


def register_of(names: list[str]) -> str:
    """Deterministic outfit-level register label from GT category names."""
    cats = set(names)
    slots = [GT_SLOT_MAP[c] for c in cats if c in GT_SLOT_MAP]
    has = lambda *xs: any(x in cats for x in xs)
    outer = has("jacket", "coat", "vest", "cape")
    tshirt = has("top, t-shirt, sweatshirt")
    shirt = has("shirt, blouse")
    bottom = has("pants", "shorts", "skirt")
    dress = has("dress, jumpsuit", "dress", "jumpsuit")
    if dress and not tshirt:
        return "evening"
    if has("tie") or (shirt and bottom and has("jacket", "coat", "vest", "belt")):
        return "workwear"
    if (has("tights, stockings", "shorts") and tshirt) and not outer:
        return "athleisure"
    if has("coat", "jacket") and shirt and has("sweater", "cardigan", "pants"):
        return "heritage"
    if tshirt and outer:
        return "street"
    if (dress or has("skirt")) and has("hat"):
        return "boho"
    if 0 < len(slots) <= 3 and not outer and "accessory" not in slots:
        return "minimal"
    return "__none__"


class _StreamTimeout(Exception):
    pass


def _alarm(_sig, _frame):
    raise _StreamTimeout()


def _next_with_timeout(it, seconds: int = 45):
    """Guard HF-stream shard stalls: SIGALRM breaks a hung next() (Linux/Colab)."""
    old = signal.signal(signal.SIGALRM, _alarm)
    signal.alarm(seconds)
    try:
        return next(it)
    finally:
        signal.alarm(0)
        signal.signal(signal.SIGALRM, old)


def stream_data(preprocess, seed: int):
    """Stream HF fashionpedia train → list of {image_id, register, slots, crops(PIL)}.

    A hung shard fetch is broken by a 45s SIGALRM guard and the stream resumes
    via `ds.skip(i+1)` (drops only the stalled example).
    """
    from datasets import load_dataset
    from PIL import Image
    import io

    ds = load_dataset("detection-datasets/fashionpedia", split="train", streaming=True)
    names = ds.features["objects"]["category"].feature.names
    it = iter(ds)

    outfits = []
    n_crops = 0
    i = -1
    stalls = 0
    while i + 1 < MAX_IMAGES and n_crops < MAX_CROPS:
        try:
            ex = _next_with_timeout(it)
        except StopIteration:
            break
        except _StreamTimeout:
            stalls += 1
            log(f"stream stall at example {i + 1} — skipping and resuming (stalls={stalls})")
            if stalls > 15:
                log("too many stalls — stopping stream with data collected so far")
                break
            i += 1
            ds = load_dataset("detection-datasets/fashionpedia", split="train", streaming=True).skip(i + 1)
            it = iter(ds)
            continue
        i += 1
        image_id = str(ex.get("image_id", f"img_{i}"))
        objs = ex.get("objects") or {}
        bboxes = objs.get("bbox") or []
        cats = objs.get("category") or []
        raw = ex.get("image")
        try:
            img = raw.convert("RGB") if isinstance(raw, Image.Image) else Image.open(io.BytesIO(raw)).convert("RGB")
        except Exception:
            continue
        crop_imgs: list[Image.Image] = []
        crop_slots: list[str] = []
        cat_names: list[str] = []
        for j in range(len(bboxes)):
            cat_id = cats[j] if j < len(cats) else None
            if cat_id is None or not (0 <= int(cat_id) < len(names)):
                continue
            name = names[int(cat_id)]
            cat_names.append(name)
            slot = GT_SLOT_MAP.get(name)
            if slot is None:
                continue
            x1, y1, x2, y2 = [float(v) for v in bboxes[j][:4]]
            if x2 - x1 < MIN_CROP_PX or y2 - y1 < MIN_CROP_PX:
                continue
            box = (max(0, int(x1)), max(0, int(y1)), min(img.width, int(x2)), min(img.height, int(y2)))
            if box[2] - box[0] < MIN_CROP_PX or box[3] - box[1] < MIN_CROP_PX:
                continue
            try:
                crop = img.crop(box).resize((IMG_SIZE, IMG_SIZE))
                tensor = preprocess(crop)
            except Exception:
                continue
            crop_imgs.append(tensor)
            crop_slots.append(slot)
            n_crops += 1
            if n_crops >= MAX_CROPS:
                break
        if not crop_imgs:
            continue
        outfits.append(
            {
                "image_id": image_id,
                "register": register_of(cat_names),
                "slots": sorted(set(crop_slots)),
                "tensors": crop_imgs,
                "slot_labels": crop_slots,
            }
        )
        if len(outfits) % 100 == 0:
            log(f"streamed outfits={len(outfits)} crops={n_crops} examples={i}")
    log(f"data ready: {len(outfits)} outfits, {n_crops} crops (stalls={stalls})")
    return outfits


def inject_lora(model, rank: int, alpha: int) -> int:
    """Replace attention Linear layers inside model.visual with LoRA wrappers."""
    import torch
    import torch.nn as nn

    class LoRALinear(nn.Module):
        def __init__(self, base: nn.Linear):
            super().__init__()
            self.base = base
            for p in base.parameters():
                p.requires_grad = False
            self.scale = alpha / rank
            dev = base.weight.device
            self.A = nn.Parameter(torch.empty(rank, base.in_features, device=dev))
            self.B = nn.Parameter(torch.zeros(base.out_features, rank, device=dev))
            nn.init.kaiming_uniform_(self.A, a=math.sqrt(5))

        def forward(self, x):
            return self.base(x) + (x @ self.A.T @ self.B.T) * self.scale

    targets = []
    for name, mod in model.visual.named_modules():
        if isinstance(mod, nn.Linear) and ("attn" in name and ("qkv" in name or "proj" in name)):
            targets.append(name)
    if not targets:
        for name, mod in model.visual.named_modules():
            if isinstance(mod, nn.Linear) and ("qkv" in name or "proj" in name):
                targets.append(name)
    if not targets:
        raise SystemExit("no attention Linear layers found in model.visual")
    for name in targets:
        parent_name, _, attr = name.rpartition(".")
        parent = model.visual.get_submodule(parent_name) if parent_name else model.visual
        setattr(parent, attr, LoRALinear(getattr(parent, attr)))
    log(f"LoRA injected into {len(targets)} layers (rank={rank}, alpha={alpha}): {targets[:4]}...")
    return len(targets)


def embed_outfits(model, outfits, device):
    """Outfit-level L2-normalized mean embeddings + labels (eval order)."""
    import numpy as np
    import torch

    model.eval()
    feats, ys, groups = [], [], []
    with torch.no_grad():
        for o in outfits:
            batch = torch.stack(o["tensors"]).to(device)
            with torch.autocast(device_type="cuda", dtype=torch.float16):
                vecs = model.visual(batch).float()
            v = vecs.mean(dim=0).cpu().numpy()
            feats.append(v / (np.linalg.norm(v) + 1e-9))
            ys.append(o["register"])
            groups.append("|".join(o["slots"]) or "other")
    return outfits, np.stack(feats), np.array(ys), np.array(groups)


def probe_battery(name: str, classes: list[str], X, y, group, min_per_class: int) -> dict:
    """One-vs-rest 5-fold logistic probes + AUC + within-group guard (T-113 identical)."""
    from sklearn.linear_model import LogisticRegression
    from sklearn.metrics import roc_auc_score
    from sklearn.model_selection import StratifiedKFold
    import numpy as np

    report: dict = {"n_items": int(len(y)), "classes": {}}
    aucs, lifts = [], []
    for cls in classes:
        ybin = (y == cls).astype(int)
        n = int(ybin.sum())
        if n < min_per_class or n == len(ybin):
            continue
        probs = np.zeros(len(ybin))
        skf = StratifiedKFold(5, shuffle=True, random_state=SEED)
        for tr, te in skf.split(X, ybin):
            lr = LogisticRegression(max_iter=2000, C=1.0)
            lr.fit(X[tr], ybin[tr])
            probs[te] = lr.predict_proba(X[te])[:, 1]
        auc_all = float(roc_auc_score(ybin, probs))
        ok_groups = [
            g for g in set(group.tolist())
            if g != "other" and ((group == g) & (y == cls)).sum() >= 20
        ]
        sub = np.isin(group, ok_groups)
        auc_grp = (
            float(roc_auc_score(ybin[sub], probs[sub]))
            if sub.sum() > 40 and 0 < ybin[sub].sum() < sub.sum()
            else None
        )
        report["classes"][cls] = {
            "n": n,
            "auc_overall": round(auc_all, 4),
            "auc_within_group": round(auc_grp, 4) if auc_grp else None,
        }
        aucs.append(auc_all)
        if auc_grp:
            lifts.append(auc_grp - 0.5)
        log(f"[{name}] {cls:13s} n={n:4d} AUC={auc_all:.3f} within-group={auc_grp}")
    mean_auc = float(np.mean(aucs)) if aucs else 0.0
    mean_lift = float(np.mean(lifts)) if lifts else 0.0
    report["gate"] = {
        "mean_auc_overall": round(mean_auc, 4),
        "mean_within_group_lift": round(mean_lift, 4),
        "rule": "mean AUC>=0.65 AND within-group lift>0.03",
    }
    return report


def upload_eval(blob: str, status: str = "complete") -> None:
    token = os.environ.get("GH_TOKEN")
    repo = os.environ.get("GH_REPO", "anaypurohit0907/StyleMe.ai")
    if not token:
        log("upload_eval: no GH_TOKEN — eval NOT persisted")
        return
    import urllib.error

    url = f"https://api.github.com/repos/{repo}/contents/ml/artifacts/mobileclip_lora_eval.json"
    hdr = {"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json"}
    payload = {
        "message": f"ml: T-152 MobileCLIP LoRA fine-tune eval ({status})",
        "content": base64.b64encode(blob.encode()).decode(),
    }
    try:
        meta = json.load(urllib.request.urlopen(urllib.request.Request(url, headers=hdr)))
        payload["sha"] = meta["sha"]
    except urllib.error.HTTPError as e:
        if e.code != 404:
            log(f"upload_eval: base read failed ({e.code})")
            return
    for attempt in (1, 2):
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode(),
            headers={**hdr, "Content-Type": "application/json"},
            method="PUT",
        )
        try:
            json.load(urllib.request.urlopen(req))
            log(f"EVAL_UPLOADED: {status} (attempt {attempt})")
            return
        except urllib.error.HTTPError as e:
            if e.code == 409 and attempt == 1:
                try:
                    meta = json.load(urllib.request.urlopen(urllib.request.Request(url, headers=hdr)))
                    payload["sha"] = meta["sha"]
                    continue
                except Exception:
                    pass
            log(f"upload_eval failed ({e.code}): {e.read()[:200]!r}")


def main() -> None:
    t0 = time.time()
    log("T-152 MobileCLIP-S1 LoRA fine-tune")
    pip_install()
    import numpy as np
    import torch
    import open_clip

    torch.manual_seed(SEED)
    device = "cuda" if torch.cuda.is_available() else "cpu"
    log(f"device={device} cuda={torch.cuda.get_device_name(0) if torch.cuda.is_available() else 'none'}")

    model, _, preprocess = open_clip.create_model_and_transforms("MobileCLIP-S1", pretrained="datacompdr")
    model.eval().to(device)
    for p in model.parameters():
        p.requires_grad = False
    global IMG_SIZE
    _size = getattr(model.visual, "image_size", IMG_SIZE) or IMG_SIZE
    IMG_SIZE = int(_size[0]) if isinstance(_size, (tuple, list)) else int(_size)
    log(f"image size={IMG_SIZE}")

    outfits = stream_data(preprocess, SEED)
    # Deterministic image-level split (no outfit leaks across train/val).
    train_outfits, val_outfits = [], []
    for o in outfits:
        h = sum(ord(c) for c in o["image_id"]) % 100
        (val_outfits if h < 15 else train_outfits).append(o)
    log(f"split: train={len(train_outfits)} val={len(val_outfits)} outfits")

    # Frozen baseline embeddings for the register battery + slot probe.
    _, X_base, y_base, g_base = embed_outfits(model, val_outfits, device)
    classes = sorted(set(y_base.tolist()) - {"__none__"})
    base_register = probe_battery("baseline", classes, X_base, y_base, g_base, MIN_PER_CLASS)
    log(f"baseline register mean AUC={base_register['gate']['mean_auc_overall']}")

    from sklearn.linear_model import LogisticRegression

    slot_to_idx = {s: i for i, s in enumerate(SLOTS)}
    # Frozen slot linear probe on val crops (retention reference).
    val_crop_x, val_crop_y = [], []
    with torch.no_grad():
        for o in val_outfits:
            batch = torch.stack(o["tensors"]).to(device)
            with torch.autocast(device_type="cuda", dtype=torch.float16):
                vecs = model.visual(batch).float().cpu().numpy()
            for v, s in zip(vecs, o["slot_labels"]):
                val_crop_x.append(v / (np.linalg.norm(v) + 1e-9))
                val_crop_y.append(slot_to_idx[s])
    Xv = np.stack(val_crop_x)
    yv = np.array(val_crop_y)
    # Split val crops half for probe fit / half for eval to avoid optimistic bias.
    rng = np.random.default_rng(SEED)
    perm = rng.permutation(len(yv))
    fit_idx, ev_idx = perm[: len(perm) // 2], perm[len(perm) // 2 :]
    frozen_slot_probe = LogisticRegression(max_iter=2000, C=1.0).fit(Xv[fit_idx], yv[fit_idx])
    frozen_slot_acc = float((frozen_slot_probe.predict(Xv[ev_idx]) == yv[ev_idx]).mean())
    log(f"frozen slot linear-probe val acc={frozen_slot_acc:.3f}")

    # LoRA injection + heads.
    n_lora = inject_lora(model, LORA_RANK, LORA_ALPHA)
    slot_head = torch.nn.Linear(512, len(SLOTS)).to(device)
    reg_head = torch.nn.Linear(512, len(REGISTERS)).to(device)
    reg_to_idx = {r: i for i, r in enumerate(REGISTERS)}
    params = [p for p in model.parameters() if p.requires_grad] + list(slot_head.parameters()) + list(reg_head.parameters())
    opt = torch.optim.AdamW(
        [
            {"params": [p for p in model.parameters() if p.requires_grad], "lr": LR_LORA},
            {"params": list(slot_head.parameters()) + list(reg_head.parameters()), "lr": LR_HEAD},
        ],
        weight_decay=0.01,
    )

    # Flatten training crops into (tensor, slot, register_idx).
    train_items = []
    for o in train_outfits:
        ri = reg_to_idx.get(o["register"], -1)
        for t, s in zip(o["tensors"], o["slot_labels"]):
            train_items.append((t, slot_to_idx[s], ri))
    log(f"train crops={len(train_items)} steps/epoch={math.ceil(len(train_items)/BATCH)}")
    rng.shuffle(train_items)

    model.train()
    step = 0
    for epoch in range(EPOCHS):
        for b0 in range(0, len(train_items), BATCH):
            batch = train_items[b0 : b0 + BATCH]
            imgs = torch.stack([b[0] for b in batch]).to(device)
            ys = torch.tensor([b[1] for b in batch], device=device)
            rs = torch.tensor([b[2] for b in batch], device=device)
            opt.zero_grad()
            with torch.autocast(device_type="cuda", dtype=torch.float16):
                feats = model.visual(imgs).float()
                slot_logits = slot_head(feats)
                reg_logits = reg_head(feats)
                loss = torch.nn.functional.cross_entropy(slot_logits, ys)
                mask = rs >= 0
                if mask.any():
                    loss = loss + REG_LOSS_W * torch.nn.functional.cross_entropy(reg_logits[mask], rs[mask])
            loss.backward()
            opt.step()
            step += 1
            if step % 50 == 0:
                acc = float((slot_logits.argmax(1) == ys).float().mean())
                log(f"epoch={epoch} step={step} loss={float(loss):.3f} slot_acc={acc:.3f} elapsed={time.time()-t0:.0f}s")
        log(f"epoch {epoch} done in {time.time()-t0:.0f}s")

    # ---- Eval: register battery + slot retention ----
    model.eval()
    _, X_ft, y_ft, g_ft = embed_outfits(model, val_outfits, device)
    ft_register = probe_battery("fine-tuned", classes, X_ft, y_ft, g_ft, MIN_PER_CLASS)
    base_auc = base_register["gate"]["mean_auc_overall"]
    ft_auc = ft_register["gate"]["mean_auc_overall"]
    ft_lift = ft_register["gate"]["mean_within_group_lift"]
    register_go = ft_auc >= 0.65 and ft_lift > 0.03 and (ft_auc - base_auc) >= 0.05

    with torch.no_grad():
        ft_slot_preds = []
        for o in val_outfits:
            batch = torch.stack(o["tensors"]).to(device)
            with torch.autocast(device_type="cuda", dtype=torch.float16):
                feats = model.visual(batch).float()
            ft_slot_preds.extend(slot_head(feats).argmax(1).cpu().numpy().tolist())
    # align to Xv order (val_outfits order) — reuse ev_idx on the same ordering
    ft_slot_acc = float((np.array(ft_slot_preds)[ev_idx] == yv[ev_idx]).mean())
    slot_ok = ft_slot_acc >= frozen_slot_acc - 0.02
    verdict = "GO" if (register_go and slot_ok) else "NO-GO"

    result = {
        "task": "T-152 MobileCLIP-S1 LoRA fine-tune (Option B)",
        "approach": f"LoRA rank={LORA_RANK} alpha={LORA_ALPHA} on {n_lora} image-tower attention linears + slot/register heads",
        "data": {"source": "HF detection-datasets/fashionpedia train (streamed)", "outfits": len(outfits), "train": len(train_outfits), "val": len(val_outfits), "crops": sum(len(o["tensors"]) for o in outfits)},
        "rule_table": RULE_TABLE,
        "register_baseline": base_register,
        "register_finetuned": ft_register,
        "slot_retention": {
            "frozen_linear_probe_val_acc": round(frozen_slot_acc, 4),
            "finetuned_head_val_acc": round(ft_slot_acc, 4),
            "gate": "fine >= frozen - 0.02",
            "pass": bool(slot_ok),
        },
        "register_gate": {
            "baseline_mean_auc": base_auc,
            "finetuned_mean_auc": ft_auc,
            "delta": round(ft_auc - base_auc, 4),
            "within_group_lift": ft_lift,
            "pass": bool(register_go),
            "rule": "fine AUC>=0.65 AND lift>0.03 AND delta>=+0.05",
        },
        "verdict": verdict,
        "elapsed_s": round(time.time() - t0, 1),
    }

    if verdict == "GO":
        # Merge LoRA into base weights (zero runtime change) + export fp32 ONNX.
        with torch.no_grad():
            for name, mod in list(model.visual.named_modules()):
                if mod.__class__.__name__ == "LoRALinear":
                    merged = mod.base.weight + (mod.B @ mod.A) * mod.scale
                    mod.base.weight.copy_(merged)
        log("LoRA merged into base weights")
        # Same export path as notebook 01 cell 16 (pixels -> features, folded
        # external data, 1x3xIMG_SIZE input) so the app bundle swap is drop-in.
        dummy = torch.randn(1, 3, IMG_SIZE, IMG_SIZE)
        onnx_path = "/content/mobileclip_s1_image_ft.onnx"
        try:
            model.visual.eval().cpu()
            torch.onnx.export(
                model.visual,
                (dummy,),
                onnx_path,
                opset_version=17,
                do_constant_folding=True,
                input_names=["pixels"],
                output_names=["features"],
            )
            import onnx
            from onnx.external_data_helper import convert_model_from_external_data

            _m = onnx.load(onnx_path)
            convert_model_from_external_data(_m)
            onnx.save_model(_m, onnx_path, save_as_external_data=False)
            _data = onnx_path + ".data"
            if os.path.exists(_data):
                os.remove(_data)
            result["onnx_export"] = {"path": onnx_path, "bytes": os.path.getsize(onnx_path)}
            log(f"ONNX exported {onnx_path} ({os.path.getsize(onnx_path)/1e6:.1f} MB)")
        except Exception as e:  # noqa: BLE001
            result["onnx_export"] = {"error": str(e)[:300]}
            log(f"ONNX export failed: {e}")
        try:
            torch.save(model.visual.state_dict(), "/content/mobileclip_s1_visual_ft.pt")
        except Exception as e:  # noqa: BLE001
            log(f"state_dict save failed: {e}")

    blob = json.dumps(result, indent=1)
    log(blob)
    Path("/content/mobileclip_lora_eval.json").write_text(blob)
    upload_eval(blob, "complete")
    log("EVAL_B64:" + base64.b64encode(blob.encode()).decode())


if __name__ == "__main__":
    try:
        main()
    except Exception:
        import traceback

        tb = traceback.format_exc()
        log("CRASH:\n" + tb)
        crash = {"task": "T-152 MobileCLIP-S1 LoRA fine-tune", "status": "crashed", "traceback": tb[-3000:]}
        blob = json.dumps(crash, indent=1)
        try:
            upload_eval(blob, "crashed")
        except Exception:
            pass
        log("EVAL_B64:" + base64.b64encode(blob.encode()).decode())
        sys.exit(1)
