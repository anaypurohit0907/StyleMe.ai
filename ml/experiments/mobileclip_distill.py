#!/usr/bin/env python3
"""T-152 Option C — distill MobileCLIP-S1's image tower from a larger CLIP (remote T4).

Anay's unlock: retrain the encoder. LoRA + register-supervision alone (Option B,
`mobileclip_lora_finetune.py`) moved register in the right direction (within-group
lift +0.21) but could not hold retention while clearing Δ≥+0.05. Option C is the
label-free lever: embed the T-113 labeled pack (16,275 fashionpedia-train crops)
with a LARGE teacher CLIP (OpenCLIP ViT-L/14), then train the MobileCLIP-S1
image tower (LoRA rank 8 on attention linears + a 512→768 projection head) to
match the teacher's embeddings (cosine distillation) with an auxiliary register
head on the T-113 labels. Distillation transfers broad fashion-aware structure
(no label dependence); the student keeps the same 512-d interface after merge.

Gates (same T-113 battery on the 516-outfit held-out split, comparable to v2/v3):
  1. REGISTER: fine mean OvR AUC >= 0.65 AND within-group lift > 0.03 AND
     delta vs frozen student baseline >= +0.05.
  2. TEACHER ALIGNMENT: held-out crop cosine(student_proj, teacher) >= 0.60
     (sanity that distillation actually landed; ViT-L vs MobileCLIP spaces are
     different, so 0.60 is a floor, not a target).
  3. On GO: LoRA merged into base weights; fp32 ONNX export (pixels→features)
     for the next release; projection head is training-only (discarded).

Run (remote T4 only):
    colab upload -s coco-t152-v2 /tmp/opencode/t113_fpi_register.tar /content/t113_fpi_register.tar
    colab exec -s coco-t152-v2 --timeout 7200 --env GH_TOKEN=$(gh auth token) \
      --file ml/experiments/mobileclip_distill.py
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
PROGRESS_LOG = Path("/content/t152_distill_progress.log")
IMG_SIZE = 256
BATCH = 32
EPOCHS = 2
LR_LORA = 2e-4
LR_HEAD = 2e-3
LORA_RANK = 8
LORA_ALPHA = 16
REG_CE_W = 0.5
MIN_PER_CLASS = 20
VAL_PCT = 15
ARTIFACT = "ml/artifacts/mobileclip_distill_eval.json"
REGISTERS = ["athleisure", "boho", "evening", "heritage", "minimal", "street", "workwear"]
TEACHER_NAME = "ViT-L-14"
TEACHER_PRETRAINED = "openai"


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
    if not TAR_PATH.exists():
        raise SystemExit(f"missing {TAR_PATH} — colab upload the T-113 tar first")
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    if not (OUT_DIR / "labels.jsonl").exists():
        log(f"extracting {TAR_PATH} ...")
        with tarfile.open(TAR_PATH) as t:
            t.extractall(OUT_DIR, filter="data")
    rows = [json.loads(line) for line in (OUT_DIR / "labels.jsonl").read_text().splitlines() if line]
    outfits = []
    for i, row in enumerate(rows):
        paths = [str(OUT_DIR / "crops" / n) for n in (row.get("crops") or []) if (OUT_DIR / "crops" / n).exists()]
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
            log(f"indexed outfits={len(outfits)}")
    log(f"data ready: {len(outfits)} outfits, {sum(len(o['crop_paths']) for o in outfits)} crops")
    return outfits


def load_images(paths, preprocess, device):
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

    targets = [
        name
        for name, mod in model.visual.named_modules()
        if isinstance(mod, nn.Linear) and ("attn" in name and ("qkv" in name or "proj" in name))
    ]
    if not targets:
        targets = [
            name
            for name, mod in model.visual.named_modules()
            if isinstance(mod, nn.Linear) and ("qkv" in name or "proj" in name)
        ]
    if not targets:
        raise SystemExit("no attention Linear layers found in model.visual")
    for name in targets:
        parent_name, _, attr = name.rpartition(".")
        parent = model.visual.get_submodule(parent_name) if parent_name else model.visual
        setattr(parent, attr, LoRALinear(getattr(parent, attr)))
    log(f"LoRA injected into {len(targets)} layers (rank={rank}, alpha={alpha})")
    return len(targets)


def embed_outfits(model, outfits, preprocess, device):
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
        "message": f"ml: T-152 MobileCLIP distillation eval ({status})",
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
    log("T-152 Option C — MobileCLIP-S1 distilled from OpenCLIP ViT-L/14 (T-113 pack)")
    pip_install()
    import numpy as np
    import torch
    import open_clip

    torch.manual_seed(SEED)
    device = "cuda" if torch.cuda.is_available() else "cpu"
    log(f"device={device} cuda={torch.cuda.get_device_name(0) if torch.cuda.is_available() else 'none'}")

    student, _, preprocess = open_clip.create_model_and_transforms("MobileCLIP-S1", pretrained="datacompdr")
    student.eval().to(device)
    for p in student.parameters():
        p.requires_grad = False
    global IMG_SIZE
    _size = getattr(student.visual, "image_size", IMG_SIZE) or IMG_SIZE
    IMG_SIZE = int(_size[0]) if isinstance(_size, (tuple, list)) else int(_size)
    log(f"student image size={IMG_SIZE}")

    teacher, _, teacher_preprocess = open_clip.create_model_and_transforms(
        TEACHER_NAME, pretrained=TEACHER_PRETRAINED
    )
    teacher.eval().to(device)
    for p in teacher.parameters():
        p.requires_grad = False
    log(f"teacher loaded: {TEACHER_NAME}/{TEACHER_PRETRAINED}")

    outfits = load_tar_data()
    train_outfits, val_outfits = split_outfits(outfits)
    log(f"split: train={len(train_outfits)} val={len(val_outfits)} outfits")

    X_base, y_base, g_base = embed_outfits(student, val_outfits, preprocess, device)
    classes = sorted(set(y_base.tolist()) - {"__none__"})
    base_register = probe_battery("baseline", classes, X_base, y_base, g_base, MIN_PER_CLASS)
    log(f"baseline register mean AUC={base_register['gate']['mean_auc_overall']}")

    # Flatten train crops + precompute teacher embeddings (768-d, fp16 CPU).
    reg_to_idx = {r: i for i, r in enumerate(REGISTERS)}
    train_items = []
    for o in train_outfits:
        ri = reg_to_idx.get(o["register"], -1)
        for p in o["crop_paths"]:
            train_items.append((p, ri))
    teacher_dim = 768
    teacher_feats = None
    with torch.no_grad():
        for b0 in range(0, len(train_items), 32):
            chunk = train_items[b0 : b0 + 32]
            batch = load_images([p for p, _ in chunk], teacher_preprocess, device)
            with torch.autocast(device_type="cuda", dtype=torch.float16):
                vecs = teacher.encode_image(batch).float()
            vecs = torch.nn.functional.normalize(vecs, dim=-1).cpu().half()
            if teacher_feats is None:
                teacher_dim = vecs.shape[1]
                teacher_feats = torch.empty((len(train_items), teacher_dim), dtype=torch.float16)
            teacher_feats[b0 : b0 + len(chunk)] = vecs
            if (b0 // 32) % 50 == 0:
                log(f"teacher features {b0 + len(chunk)}/{len(train_items)} dim={teacher_dim}")
    log(f"train crops={len(train_items)} labeled={sum(1 for _, r in train_items if r >= 0)} teacher_dim={teacher_dim}")

    n_lora = inject_lora(student, LORA_RANK, LORA_ALPHA)
    proj = torch.nn.Linear(512, teacher_dim).to(device)
    reg_head = torch.nn.Linear(512, len(REGISTERS)).to(device)
    opt = torch.optim.AdamW(
        [
            {"params": [p for p in student.parameters() if p.requires_grad], "lr": LR_LORA},
            {"params": list(proj.parameters()) + list(reg_head.parameters()), "lr": LR_HEAD},
        ],
        weight_decay=0.01,
    )
    rng = np.random.default_rng(SEED)
    order = rng.permutation(len(train_items))
    steps_per_epoch = math.ceil(len(order) / BATCH)
    log(f"steps/epoch={steps_per_epoch} epochs={EPOCHS}")
    student.train()
    step = 0
    for epoch in range(EPOCHS):
        for b0 in range(0, len(order), BATCH):
            idx = order[b0 : b0 + BATCH]
            imgs = load_images([train_items[i][0] for i in idx], preprocess, device)
            rs = torch.tensor([train_items[i][1] for i in idx], device=device)
            t_feat = teacher_feats[idx].float().to(device)
            opt.zero_grad()
            with torch.autocast(device_type="cuda", dtype=torch.float16):
                feats = student.visual(imgs).float()
                aligned = torch.nn.functional.normalize(proj(feats), dim=-1)
                loss = (1.0 - torch.nn.functional.cosine_similarity(aligned, t_feat, dim=-1)).mean()
                mask = rs >= 0
                if mask.any():
                    logits = reg_head(feats[mask])
                    loss = loss + REG_CE_W * torch.nn.functional.cross_entropy(logits, rs[mask])
            loss.backward()
            opt.step()
            step += 1
            if step % 50 == 0:
                log(f"epoch={epoch} step={step}/{steps_per_epoch * EPOCHS} loss={float(loss):.3f} elapsed={time.time()-t0:.0f}s")
        log(f"epoch {epoch} done in {time.time()-t0:.0f}s")

    # Eval: register battery on student 512-d features + teacher alignment.
    student.eval()
    X_ft, y_ft, g_ft = embed_outfits(student, val_outfits, preprocess, device)
    ft_register = probe_battery("fine-tuned", classes, X_ft, y_ft, g_ft, MIN_PER_CLASS)
    base_auc = base_register["gate"]["mean_auc_overall"]
    ft_auc = ft_register["gate"]["mean_auc_overall"]
    ft_lift = ft_register["gate"]["mean_within_group_lift"]
    register_go = ft_auc >= 0.65 and ft_lift > 0.03 and (ft_auc - base_auc) >= 0.05

    # Teacher alignment on held-out crops.
    align_cos = []
    with torch.no_grad():
        for o in val_outfits:
            batch = load_images(o["crop_paths"], preprocess, device)
            t_batch = load_images(o["crop_paths"], teacher_preprocess, device)
            with torch.autocast(device_type="cuda", dtype=torch.float16):
                sf = torch.nn.functional.normalize(proj(student.visual(batch).float()), dim=-1)
                tf = torch.nn.functional.normalize(teacher.encode_image(t_batch).float(), dim=-1)
            align_cos.extend(torch.nn.functional.cosine_similarity(sf, tf, dim=-1).tolist())
    mean_align = float(np.mean(align_cos)) if align_cos else 0.0
    align_ok = mean_align >= 0.60
    verdict = "GO" if (register_go and align_ok) else "NO-GO"

    result = {
        "task": "T-152 Option C — MobileCLIP-S1 distilled from OpenCLIP ViT-L/14 (T-113 pack)",
        "approach": f"LoRA rank={LORA_RANK} on {n_lora} student attention linears + 512→{teacher_dim} projection head; cosine distillation to {TEACHER_NAME}/{TEACHER_PRETRAINED} + register CE (w={REG_CE_W}); {EPOCHS} epochs",
        "data": {"source": "T-113 fpi_register tar", "outfits": len(outfits), "train": len(train_outfits), "val": len(val_outfits), "crops": sum(len(o["crop_paths"]) for o in outfits)},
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
        "teacher_alignment": {"mean_crop_cosine_student_proj_vs_teacher": round(mean_align, 4), "gate": ">= 0.60", "pass": bool(align_ok)},
        "verdict": verdict,
        "elapsed_s": round(time.time() - t0, 1),
    }

    if verdict == "GO":
        with torch.no_grad():
            for name, mod in list(student.visual.named_modules()):
                if mod.__class__.__name__ == "LoRALinear":
                    merged = mod.base.weight + (mod.B @ mod.A) * mod.scale
                    mod.base.weight.copy_(merged)
        log("LoRA merged into base weights")
        dummy = torch.randn(1, 3, IMG_SIZE, IMG_SIZE)
        onnx_path = "/content/mobileclip_s1_image_distill.onnx"
        try:
            student.visual.eval().cpu()
            torch.onnx.export(
                student.visual,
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

    blob = json.dumps(result, indent=1)
    log(blob)
    Path("/content/mobileclip_distill_eval.json").write_text(blob)
    upload_eval(blob, "complete")
    log("EVAL_B64:" + base64.b64encode(blob.encode()).decode())


if __name__ == "__main__":
    try:
        main()
    except Exception:
        import traceback

        tb = traceback.format_exc()
        log("CRASH:\n" + tb)
        crash = {"task": "T-152 Option C distill", "status": "crashed", "traceback": tb[-3000:]}
        blob = json.dumps(crash, indent=1)
        try:
            upload_eval(blob, "crashed")
        except Exception:
            pass
        log("EVAL_B64:" + base64.b64encode(blob.encode()).decode())
        sys.exit(1)
