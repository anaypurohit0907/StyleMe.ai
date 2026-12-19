#!/usr/bin/env python3
"""T-152 — MobileCLIP-S1 image-tower LoRA fine-tune (Option B, remote T4).

Anay's unlock (2026-12-19): "no need to freeze MobileCLIP — retrain it to make
it better." Every encoder-bound dimension (style register 0.526→NO-GO, sheen
NO-GO, fabric 0.679 classical patch, pair-head street 0.749) died on frozen
MobileCLIP-S1 embeddings. This script fine-tunes the IMAGE tower with LoRA
(rank-8 adapters on the FastViT attention q/kv/proj linears — base weights
intact, mergeable into the same fp32 ONNX, zero runtime change) and validates
against the exact gate that failed on the frozen encoder.

Data: the T-113 arm-b labeled outfit pack (`/content/t113_fpi_register.tar`,
built by `fpi_register_probe_prep.py`: 3,650 outfits / 16,275 fashionpedia-train
GT crops with outfit-level style-register labels + slot sets). The same pack
gave frozen MobileCLIP-S1 register mean OvR AUC **0.6051** (T-113 NO-GO) — so
the fine-tuned result is directly comparable to the failed baseline.

Memory-light pipeline: crops stay on disk; only paths are held in RAM and
preprocessed per batch (16k float32 tensors would be ~12.8 GB — thrash trap).

Training: LoRA (rank 8, alpha 16) on attention linears + a 7-way register head
on the 512-d pooled features, with a cosine self-distillation term against the
FROZEN image tower (prevents catastrophic forgetting while adapting to
register). Only LoRA params + head train. 2 epochs on ~14k train crops.

Gates (printed + uploaded to ml/artifacts/mobileclip_lora_eval_t113.json):
  1. REGISTER (the unlock): held-out outfits (15% by md5(image_id)), 5-fold
     OvR logistic battery identical to T-113. GO = fine mean AUC >= 0.65 AND
     within-group lift > 0.03 AND delta vs frozen baseline >= +0.05.
  2. RETENTION: mean cosine(frozen, fine-tuned) on held-out crops >= 0.85
     (the tower keeps its general visual geometry).
  3. On GO: LoRA merged into base weights, fp32 ONNX exported (same
     pixels→features interface as notebook 01 cell 16) for the next release.

Run (heavy remote compute — Colab T4 only):

    colab upload -s coco-t152-v2 /tmp/opencode/t113_fpi_register.tar \
      /content/t113_fpi_register.tar
    colab exec -s coco-t152-v2 --timeout 7200 \
      --env GH_TOKEN=$(gh auth token) --file ml/experiments/mobileclip_lora_finetune.py

Session-death-safe: progress lines go to stdout + /content/t152_progress.log;
eval blob printed as EVAL_B64 and uploaded via the GitHub contents API on
success AND crash.
"""
from __future__ import annotations

import base64
import hashlib
import json
import math
import os
import subprocess
import sys
import tarfile
import time
import urllib.request
from pathlib import Path

SEED = 20261219
TAR_PATH = Path("/content/t113_fpi_register.tar")
OUT_DIR = Path("/content/fpi_reg")
PROGRESS_LOG = Path("/content/t152_progress.log")
IMG_SIZE = 256
BATCH = 32
EPOCHS = 4
LR_LORA = 1e-4
LR_HEAD = 2e-3
LORA_RANK = 8
LORA_ALPHA = 16
DISTILL_W = 2.0
MIN_PER_CLASS = 20
VAL_PCT = 15
ARTIFACT = "ml/artifacts/mobileclip_lora_eval_t113.json"
REGISTERS = ["athleisure", "boho", "evening", "heritage", "minimal", "street", "workwear"]


def log(msg: str) -> None:
    line = f"[{time.strftime('%H:%M:%S')}] {msg}"
    print(line, flush=True)
    try:
        with open(PROGRESS_LOG, "a", encoding="utf-8") as fh:
            fh.write(line + "\n")
    except Exception:
        pass


def pip_install() -> None:
    pkgs = ["-q", "open-clip-torch", "scikit-learn", "pillow", "onnx"]
    log("pip " + " ".join(pkgs))
    subprocess.run([sys.executable, "-m", "pip", "install", *pkgs], check=True)


def load_tar_data():
    """T-113 labeled outfit pack → list of {image_id, register, slots, crop_paths}."""
    if not TAR_PATH.exists():
        raise SystemExit(f"missing {TAR_PATH} — colab upload the T-113 tar first")
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    if not (OUT_DIR / "labels.jsonl").exists():
        log(f"extracting {TAR_PATH} ...")
        with tarfile.open(TAR_PATH) as t:
            t.extractall(OUT_DIR, filter="data")
    rows = [json.loads(line) for line in (OUT_DIR / "labels.jsonl").read_text().splitlines() if line]
    outfits = []
    n_skip = 0
    for i, row in enumerate(rows):
        paths = []
        for name in row.get("crops") or []:
            p = OUT_DIR / "crops" / name
            if p.exists():
                paths.append(str(p))
            else:
                n_skip += 1
        if not paths:
            continue
        outfits.append(
            {
                "image_id": str(row.get("image_id", i)),
                "register": row.get("register") or "__none__",
                "slots": list(row.get("slots") or []),
                "crop_paths": paths,
            }
        )
        if len(outfits) % 500 == 0:
            log(f"indexed outfits={len(outfits)} skipped_crops={n_skip}")
    log(f"data ready: {len(outfits)} outfits, {sum(len(o['crop_paths']) for o in outfits)} crops ({n_skip} skipped)")
    return outfits


def load_images(paths: list[str], preprocess, device):
    """Preprocess crop paths into a batch tensor (on-the-fly, memory-light)."""
    import torch
    from PIL import Image

    tensors = []
    for p in paths:
        img = Image.open(p).convert("RGB").resize((IMG_SIZE, IMG_SIZE), Image.BILINEAR)
        tensors.append(preprocess(img))
    return torch.stack(tensors).to(device)


def split_outfits(outfits):
    train, val = [], []
    for o in outfits:
        h = int(hashlib.md5(o["image_id"].encode()).hexdigest(), 16) % 100
        (val if h < VAL_PCT else train).append(o)
    return train, val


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


def embed_outfits(model, outfits, preprocess, device):
    """Outfit-level L2-normalized mean embeddings + labels (eval order)."""
    import numpy as np
    import torch

    model.eval()
    feats, ys, groups = [], [], []
    with torch.no_grad():
        for o in outfits:
            batch = load_images(o["crop_paths"], preprocess, device)
            with torch.autocast(device_type="cuda", dtype=torch.float16):
                vecs = model.visual(batch).float()
            v = vecs.mean(dim=0).cpu().numpy()
            feats.append(v / (np.linalg.norm(v) + 1e-9))
            ys.append(o["register"])
            groups.append("|".join(sorted(o["slots"])) or "other")
    return np.stack(feats), np.array(ys), np.array(groups)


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
            if g != "other" and ((group == g) & (y == cls)).sum() >= 5
        ]
        sub = np.isin(group, ok_groups)
        auc_grp = (
            float(roc_auc_score(ybin[sub], probs[sub]))
            if sub.sum() > 20 and 0 < ybin[sub].sum() < sub.sum()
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

    url = f"https://api.github.com/repos/{repo}/contents/{ARTIFACT}"
    hdr = {"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json"}
    payload = {
        "message": f"ml: T-152 MobileCLIP LoRA fine-tune eval (T-113 labels, {status})",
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
    try:
        PROGRESS_LOG.write_text("")
    except Exception:
        pass
    log("T-152 MobileCLIP-S1 LoRA fine-tune (T-113 labeled pack + self-distillation, memory-light) v3")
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

    outfits = load_tar_data()
    train_outfits, val_outfits = split_outfits(outfits)
    log(f"split: train={len(train_outfits)} val={len(val_outfits)} outfits")

    # Frozen baseline: register battery on held-out outfits (expect ≈ T-113's 0.6051).
    X_base, y_base, g_base = embed_outfits(model, val_outfits, preprocess, device)
    classes = sorted(set(y_base.tolist()) - {"__none__"})
    base_register = probe_battery("baseline", classes, X_base, y_base, g_base, MIN_PER_CLASS)
    log(f"baseline register mean AUC={base_register['gate']['mean_auc_overall']} (T-113 full-pack was 0.6051)")

    # Flatten train crops as (path, reg_idx) + precompute frozen teacher features
    # in path batches (float16 on CPU: 14k × 512 × 2B ≈ 14 MB).
    reg_to_idx = {r: i for i, r in enumerate(REGISTERS)}
    train_items = []
    for o in train_outfits:
        ri = reg_to_idx.get(o["register"], -1)
        for p in o["crop_paths"]:
            train_items.append((p, ri))
    teacher = torch.empty((len(train_items), 512), dtype=torch.float16)
    with torch.no_grad():
        for b0 in range(0, len(train_items), 64):
            chunk = train_items[b0 : b0 + 64]
            batch = load_images([p for p, _ in chunk], preprocess, device)
            with torch.autocast(device_type="cuda", dtype=torch.float16):
                vecs = model.visual(batch).float()
            teacher[b0 : b0 + len(chunk)] = torch.nn.functional.normalize(vecs, dim=-1).cpu().half()
            if (b0 // 64) % 40 == 0:
                log(f"teacher features {b0 + len(chunk)}/{len(train_items)}")
    log(f"train crops={len(train_items)} labeled={sum(1 for _, r in train_items if r >= 0)}")

    # LoRA injection + register head.
    n_lora = inject_lora(model, LORA_RANK, LORA_ALPHA)
    reg_head = torch.nn.Linear(512, len(REGISTERS)).to(device)
    opt = torch.optim.AdamW(
        [
            {"params": [p for p in model.parameters() if p.requires_grad], "lr": LR_LORA},
            {"params": list(reg_head.parameters()), "lr": LR_HEAD},
        ],
        weight_decay=0.01,
    )

    rng = np.random.default_rng(SEED)
    order = rng.permutation(len(train_items))
    steps_per_epoch = math.ceil(len(order) / BATCH)
    log(f"steps/epoch={steps_per_epoch} epochs={EPOCHS}")
    model.train()
    step = 0
    for epoch in range(EPOCHS):
        for b0 in range(0, len(order), BATCH):
            idx = order[b0 : b0 + BATCH]
            imgs = load_images([train_items[i][0] for i in idx], preprocess, device)
            rs = torch.tensor([train_items[i][1] for i in idx], device=device)
            t_feat = teacher[idx].float().to(device)
            opt.zero_grad()
            with torch.autocast(device_type="cuda", dtype=torch.float16):
                feats = model.visual(imgs).float()
                loss = DISTILL_W * (
                    1.0 - torch.nn.functional.cosine_similarity(feats, t_feat, dim=-1)
                ).mean()
                mask = rs >= 0
                if mask.any():
                    logits = reg_head(feats[mask])
                    loss = loss + torch.nn.functional.cross_entropy(logits, rs[mask])
            loss.backward()
            opt.step()
            step += 1
            if step % 50 == 0:
                log(f"epoch={epoch} step={step}/{steps_per_epoch * EPOCHS} loss={float(loss):.3f} elapsed={time.time()-t0:.0f}s")
        log(f"epoch {epoch} done in {time.time()-t0:.0f}s")

    # ---- Eval: register battery + retention cosine ----
    model.eval()
    X_ft, y_ft, g_ft = embed_outfits(model, val_outfits, preprocess, device)
    ft_register = probe_battery("fine-tuned", classes, X_ft, y_ft, g_ft, MIN_PER_CLASS)
    base_auc = base_register["gate"]["mean_auc_overall"]
    ft_auc = ft_register["gate"]["mean_auc_overall"]
    ft_lift = ft_register["gate"]["mean_within_group_lift"]
    register_go = ft_auc >= 0.65 and ft_lift > 0.03 and (ft_auc - base_auc) >= 0.05

    # Retention: mean cosine(frozen, fine) over held-out crops. Snapshot LoRA B,
    # zero it (exact frozen tower), embed, restore, embed.
    saved_b = {}
    for name, mod in model.visual.named_modules():
        if mod.__class__.__name__ == "LoRALinear":
            saved_b[name] = mod.B.data.clone()
            mod.B.data.zero_()
    frozen_by_outfit = []
    with torch.no_grad():
        for o in val_outfits:
            batch = load_images(o["crop_paths"], preprocess, device)
            with torch.autocast(device_type="cuda", dtype=torch.float16):
                frozen_by_outfit.append(
                    torch.nn.functional.normalize(model.visual(batch).float(), dim=-1).cpu()
                )
    for name, mod in model.visual.named_modules():
        if mod.__class__.__name__ == "LoRALinear":
            mod.B.data.copy_(saved_b[name])
    cos_vals = []
    with torch.no_grad():
        for k, o in enumerate(val_outfits):
            batch = load_images(o["crop_paths"], preprocess, device)
            with torch.autocast(device_type="cuda", dtype=torch.float16):
                fine_feat = torch.nn.functional.normalize(model.visual(batch).float(), dim=-1).cpu()
            cos_vals.extend(
                torch.nn.functional.cosine_similarity(fine_feat, frozen_by_outfit[k], dim=-1).tolist()
            )
    mean_cos = float(np.mean(cos_vals)) if cos_vals else 0.0
    retention_ok = mean_cos >= 0.85
    verdict = "GO" if (register_go and retention_ok) else "NO-GO"

    result = {
        "task": "T-152 MobileCLIP-S1 LoRA fine-tune (Option B, T-113 labeled pack)",
        "approach": f"LoRA rank={LORA_RANK} alpha={LORA_ALPHA} on {n_lora} attention linears + register head + cosine self-distillation (w={DISTILL_W}), {EPOCHS} epochs",
        "data": {"source": "T-113 fpi_register tar (fashionpedia-train GT crops + rule-table register labels)", "outfits": len(outfits), "train": len(train_outfits), "val": len(val_outfits), "crops": sum(len(o["crop_paths"]) for o in outfits)},
        "register_baseline": base_register,
        "register_finetuned": ft_register,
        "register_gate": {
            "baseline_mean_auc": base_auc,
            "finetuned_mean_auc": ft_auc,
            "delta": round(ft_auc - base_auc, 4),
            "within_group_lift": ft_lift,
            "pass": bool(register_go),
            "rule": "fine AUC>=0.65 AND lift>0.03 AND delta>=+0.05",
        },
        "retention": {"mean_crop_cosine_frozen_vs_fine": round(mean_cos, 4), "gate": ">= 0.85", "pass": bool(retention_ok)},
        "verdict": verdict,
        "elapsed_s": round(time.time() - t0, 1),
    }

    if verdict == "GO":
        with torch.no_grad():
            for name, mod in list(model.visual.named_modules()):
                if mod.__class__.__name__ == "LoRALinear":
                    merged = mod.base.weight + (mod.B @ mod.A) * mod.scale
                    mod.base.weight.copy_(merged)
        log("LoRA merged into base weights")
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
    Path("/content/mobileclip_lora_eval_t113.json").write_text(blob)
    upload_eval(blob, "complete")
    log("EVAL_B64:" + base64.b64encode(blob.encode()).decode())


if __name__ == "__main__":
    try:
        main()
    except Exception:
        import traceback

        tb = traceback.format_exc()
        log("CRASH:\n" + tb)
        crash = {"task": "T-152 MobileCLIP-S1 LoRA fine-tune (T-113 pack)", "status": "crashed", "traceback": tb[-3000:]}
        blob = json.dumps(crash, indent=1)
        try:
            upload_eval(blob, "crashed")
        except Exception:
            pass
        log("EVAL_B64:" + base64.b64encode(blob.encode()).decode())
        sys.exit(1)
