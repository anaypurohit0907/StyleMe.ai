#!/usr/bin/env python3
"""
Fabric MobileNetV3 head eval — T-107 Phase A step 3, arm (a). Needs GPU.

    GH_TOKEN=$(gh auth token) colab run --gpu T4 --session wren-t107-head \
      --env GH_TOKEN=$(gh auth token) --timeout 3600 ml/experiments/fabric_head_eval.py

Fine-tunes torchvision MobileNetV3-small (~1.5M params) multi-class on the
same Marqo/polyvore keyword labels used by the frozen-embedding probe (NO-GO,
mean AUC 0.560) and the GLCM arm. Held-out 20% stratified split; reports
per-class one-vs-rest ROC-AUC so all three arms compare on one metric.
GO gate identical: mean AUC >= 0.65 + within-slot lift > 0.03.
"""
from __future__ import annotations

import base64
import json
import os
import random
import subprocess
import sys
import time
from pathlib import Path

import numpy as np

SEED = 20261218
MAX_PER_CLASS = 700
MIN_PER_CLASS = 200
MAX_NEGATIVES = 3000
MAX_ROWS_SEEN = 45000
IMG = 160
BATCH = 96
EPOCHS = 12

FABRIC_CLASSES = [
    "leather", "denim", "silk", "wool", "cotton", "suede",
    "knit", "lace", "velvet", "linen", "chiffon", "canvas",
]
SLOT_HINTS = {
    "shoe": "shoes", "boot": "shoes", "sneaker": "shoes", "sandal": "shoes",
    "bag": "accessory", "handbag": "accessory", "purse": "accessory",
    "jewel": "accessory", "necklace": "accessory", "earring": "accessory",
    "sunglass": "accessory", "watch": "accessory", "belt": "accessory",
    "top": "top", "shirt": "top", "tee": "top", "blouse": "top",
    "sweater": "top", "sweatshirt": "top", "hoodie": "top", "cardigan": "top",
    "dress": "dress", "gown": "dress",
    "pant": "bottom", "jean": "bottom", "trouser": "bottom",
    "legging": "bottom", "skirt": "bottom", "short": "bottom",
    "coat": "outerwear", "jacket": "outerwear", "blazer": "outerwear",
    "parka": "outerwear", "trench": "outerwear",
}


def pip_install() -> None:
    subprocess.run(
        [sys.executable, "-m", "pip", "install", "-q", "datasets", "scikit-learn", "pillow"],
        check=True,
    )


def slot_of(category: str) -> str:
    c = (category or "").lower()
    for k, v in SLOT_HINTS.items():
        if k in c:
            return v
    return "other"


def main() -> None:
    import torch
    import torch.nn as nn
    from torch.utils.data import DataLoader, Dataset
    from sklearn.metrics import roc_auc_score
    from sklearn.model_selection import train_test_split
    from torchvision import transforms
    from torchvision.models import mobilenet_v3_small

    t0 = time.time()
    pip_install()
    from datasets import load_dataset
    from PIL import Image

    torch.manual_seed(SEED)
    random.seed(SEED)
    np.random.seed(SEED)
    dev = "cuda" if torch.cuda.is_available() else "cpu"

    dd = load_dataset("Marqo/polyvore", streaming=True)
    split = next(iter(dd)) if hasattr(dd, "keys") else None
    ds = dd[split] if split else dd
    print(f"split={split} dev={dev}", flush=True)

    per_class: dict[str, int] = {c: 0 for c in FABRIC_CLASSES}
    X: list[np.ndarray] = []
    y: list[str] = []
    slots: list[str] = []
    n_neg = n_seen = 0
    for row in ds:
        n_seen += 1
        if n_seen > MAX_ROWS_SEEN:
            break
        text = " ".join(filter(None, [str(row.get(k) or "") for k in ("title", "text")])).lower()
        label = next((c for c in FABRIC_CLASSES if c in text), None)
        if label:
            if per_class[label] >= MAX_PER_CLASS:
                continue
            per_class[label] += 1
        else:
            if n_neg >= MAX_NEGATIVES:
                continue
            n_neg += 1
            label = "__none__"
        img = row.get("image")
        if img is None:
            continue
        arr = np.asarray(img.convert("RGB").resize((IMG, IMG), Image.BILINEAR), dtype=np.uint8)
        X.append(arr)
        y.append(label)
        slots.append(slot_of(str(row.get("category") or "")))
        if len(X) % 500 == 0:
            print(f"staged={len(X)} seen={n_seen} {time.time()-t0:.0f}s", flush=True)

    keep = [c for c in FABRIC_CLASSES if per_class[c] >= MIN_PER_CLASS]
    classes = keep + ["__none__"]
    cls_idx = {c: i for i, c in enumerate(classes)}
    X_arr = np.stack(X)
    y_idx = np.array([cls_idx[v] for v in y])
    slot_arr = np.array(slots)
    m = np.isin(y, classes)
    X_arr, y_idx, slot_arr = X_arr[m], y_idx[m], slot_arr[m]
    print(f"staged {X_arr.shape}, classes: {keep}", flush=True)

    tr_i, te_i = train_test_split(
        np.arange(len(y_idx)), test_size=0.2, random_state=SEED, stratify=y_idx
    )

    norm = transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
    tf_tr = transforms.Compose([transforms.ToPILImage(), transforms.RandomHorizontalFlip(), transforms.ColorJitter(0.2, 0.2, 0.1), transforms.ToTensor(), norm])
    tf_te = transforms.Compose([transforms.ToPILImage(), transforms.ToTensor(), norm])

    class Arr(Dataset):
        def __init__(self, idxs, tf):
            self.idx, self.tf = idxs, tf
        def __len__(self):
            return len(self.idx)
        def __getitem__(self, i):
            j = self.idx[i]
            return self.tf(X_arr[j]), int(y_idx[j])

    tl = DataLoader(Arr(tr_i, tf_tr), batch_size=BATCH, shuffle=True, num_workers=2, pin_memory=True)
    vl = DataLoader(Arr(te_i, tf_te), batch_size=BATCH, num_workers=2)

    model = mobilenet_v3_small(num_classes=len(classes)).to(dev)
    opt = torch.optim.AdamW(model.parameters(), lr=1e-3, weight_decay=1e-4)
    sched = torch.optim.lr_scheduler.CosineAnnealingLR(opt, EPOCHS)
    lossf = nn.CrossEntropyLoss(label_smoothing=0.1)
    for ep in range(EPOCHS):
        model.train()
        tot = 0.0
        for xb, yb in tl:
            xb, yb = xb.to(dev), yb.to(dev)
            opt.zero_grad()
            loss = lossf(model(xb), yb)
            loss.backward()
            opt.step()
            tot += loss.item() * len(yb)
        sched.step()
        print(f"epoch {ep+1}/{EPOCHS} loss={tot/len(tr_i):.4f} {time.time()-t0:.0f}s", flush=True)

    model.eval()
    probs = np.zeros((len(te_i), len(classes)), dtype=np.float32)
    with torch.no_grad():
        for i, (xb, _) in enumerate(vl):
            p = torch.softmax(model(xb.to(dev)), 1).cpu().numpy()
            probs[i * BATCH : i * BATCH + len(p)] = p
    y_te = y_idx[te_i]
    slot_te = slot_arr[te_i]

    report: dict = {"n_items": int(len(y_idx)), "n_test": int(len(te_i)), "class_counts": per_class, "classes": {}}
    aucs, within_lifts = [], []
    for cls in keep:
        ci = cls_idx[cls]
        ybin = (y_te == ci).astype(int)
        if ybin.sum() < 40:
            continue
        score = probs[:, ci]
        auc_all = float(roc_auc_score(ybin, score))
        ok_slots = [
            s for s in set(slot_te.tolist())
            if s != "other" and ((slot_te == s) & (ybin == 1)).sum() >= 30
        ]
        sub = np.isin(slot_te, ok_slots)
        auc_slot = (
            float(roc_auc_score(ybin[sub], score[sub]))
            if sub.sum() > 60 and 0 < ybin[sub].sum() < sub.sum()
            else None
        )
        report["classes"][cls] = {
            "n_test": int(ybin.sum()),
            "auc_overall": round(auc_all, 4),
            "auc_within_slot": round(auc_slot, 4) if auc_slot else None,
        }
        aucs.append(auc_all)
        if auc_slot:
            within_lifts.append(auc_slot - 0.5)
        print(f"{cls:10s} n_te={ybin.sum():4d} AUC={auc_all:.3f} within={auc_slot}", flush=True)

    mean_auc = float(np.mean(aucs)) if aucs else 0.0
    mean_lift = float(np.mean(within_lifts)) if within_lifts else 0.0
    go = mean_auc >= 0.65 and mean_lift > 0.03
    report["gate"] = {
        "mean_auc_overall": round(mean_auc, 4),
        "mean_within_slot_lift": round(mean_lift, 4),
        "verdict": "GO" if go else "NO-GO",
        "arm": "MobileNetV3-small fine-tune (multi-class softmax, OvR AUC)",
        "baselines": {"frozen_embedding": 0.5597},
        "elapsed_s": round(time.time() - t0, 1),
    }
    blob = json.dumps(report, indent=1)
    print(blob, flush=True)
    # NOTE: one-shot head eval — never persisted to ml/artifacts; landed fabric
    # artifacts are probes_fabric_final_eval.json / probes_fabric_glcm2_eval.json /
    # fabric_probe_floor_eval.json. This file was printed via EVAL_B64 only.
    Path("/content/probes_fabric_head_eval.json").write_text(blob)
    print("EVAL_B64:" + base64.b64encode(blob.encode()).decode(), flush=True)


if __name__ == "__main__":
    main()
