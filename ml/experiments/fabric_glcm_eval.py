#!/usr/bin/env python3
"""
Fabric GLCM/texture eval — T-107 Phase A step 3, arm (b).

Run on Colab (CPU runtime fine):
    GH_TOKEN=$(gh auth token) colab run --session wren-t107-glcm \
      --env GH_TOKEN=$(gh auth token) --timeout 3600 ml/experiments/fabric_glcm_eval.py

Classical texture features vs the frozen-embedding NO-GO (mean AUC 0.560):
per item we compute
  - GLCM (gray-level 8-quantized, 128px, d=[1,2,4], angles 4) stats:
    contrast / dissimilarity / homogeneity / ASM / energy / correlation
  - HSV color moments (mean/std/skew per channel) + saturation histogram
then one-vs-rest logistic 5-fold CV AUC per fabric class — same gate as the
embedding probe (mean >= 0.65 GO). Texture-aware features can see what
MobileCLIP's semantic space discarded.
"""
from __future__ import annotations

import base64
import json
import os
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image

SEED = 20261218
MAX_PER_CLASS = 700
MIN_PER_CLASS = 200
MAX_NEGATIVES = 3000
MAX_ROWS_SEEN = 45000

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
        [sys.executable, "-m", "pip", "install", "-q", "datasets", "scikit-learn", "scikit-image", "pillow"],
        check=True,
    )


def slot_of(category: str) -> str:
    c = (category or "").lower()
    for k, v in SLOT_HINTS.items():
        if k in c:
            return v
    return "other"


def glcm_features(img) -> np.ndarray:
    """GLCM stats (skimage) on 8-level gray at 128px, d=1/2/4, 4 angles."""
    from skimage.feature import graycomatrix, graycoprops

    g = np.asarray(img.convert("L").resize((128, 128), Image.BILINEAR), dtype=np.uint8)
    g = (g // 32).clip(0, 7)
    feats: list[float] = []
    gl = graycomatrix(g, distances=[1, 2, 4], angles=[0, np.pi / 4, np.pi / 2, 3 * np.pi / 4], levels=8, symmetric=True, normed=True)
    for prop in ("contrast", "dissimilarity", "homogeneity", "ASM", "energy", "correlation"):
        v = graycoprops(gl, prop).flatten()
        feats.extend([float(v.min()), float(v.mean()), float(v.max())])
    hsv = np.asarray(img.convert("HSV").resize((64, 64), Image.BILINEAR), dtype=np.float32) / 255.0
    for ch in range(3):
        c = hsv[:, :, ch].ravel()
        feats.extend([float(c.mean()), float(c.std()), float(np.mean((c - c.mean()) ** 3) + 1e-9)])
    return np.array(feats, dtype=np.float32)


def main() -> None:
    t0 = time.time()
    pip_install()
    from datasets import load_dataset
    from sklearn.linear_model import LogisticRegression
    from sklearn.metrics import roc_auc_score
    from sklearn.model_selection import StratifiedKFold
    from sklearn.preprocessing import StandardScaler
    from PIL import Image

    dd = load_dataset("Marqo/polyvore", streaming=True)
    split = next(iter(dd)) if hasattr(dd, "keys") else None
    ds = dd[split] if split else dd
    print(f"Marqo/polyvore split: {split}", flush=True)

    per_class: dict[str, int] = {c: 0 for c in FABRIC_CLASSES}
    feats: list[np.ndarray] = []
    labels: list[str] = []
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
        feats.append(glcm_features(img))
        labels.append(label)
        slots.append(slot_of(str(row.get("category") or "")))
        if len(feats) % 250 == 0:
            print(f"seen={n_seen} feat={len(feats)} {time.time()-t0:.0f}s", flush=True)

    keep = [c for c in FABRIC_CLASSES if per_class[c] >= MIN_PER_CLASS]
    X = np.stack(feats)
    y_arr, slot_arr = np.array(labels), np.array(slots)
    m = np.isin(y_arr, keep + ["__none__"])
    X, y_arr, slot_arr = X[m], y_arr[m], slot_arr[m]
    X = StandardScaler().fit_transform(X)
    print(f"features {X.shape}, classes kept: {keep}", flush=True)

    report: dict = {"n_items": int(len(y_arr)), "class_counts": per_class, "classes": {}}
    aucs, within_lifts = [], []
    for cls in keep:
        ybin = (y_arr == cls).astype(int)
        if ybin.sum() < MIN_PER_CLASS or ybin.sum() == len(ybin):
            continue
        probs = np.zeros(len(ybin))
        skf = StratifiedKFold(5, shuffle=True, random_state=SEED)
        for tr, te in skf.split(X, ybin):
            lr = LogisticRegression(max_iter=2000, C=1.0)
            lr.fit(X[tr], ybin[tr])
            probs[te] = lr.predict_proba(X[te])[:, 1]
        auc_all = float(roc_auc_score(ybin, probs))
        ok_slots = [
            s for s in set(slot_arr.tolist())
            if s != "other" and ((slot_arr == s) & (y_arr == cls)).sum() >= 30
        ]
        sub = np.isin(slot_arr, ok_slots)
        auc_slot = (
            float(roc_auc_score(ybin[sub], probs[sub]))
            if sub.sum() > 60 and 0 < ybin[sub].sum() < sub.sum()
            else None
        )
        report["classes"][cls] = {
            "n": int(ybin.sum()),
            "auc_overall": round(auc_all, 4),
            "auc_within_slot": round(auc_slot, 4) if auc_slot else None,
        }
        aucs.append(auc_all)
        if auc_slot:
            within_lifts.append(auc_slot - 0.5)
        print(f"{cls:10s} n={ybin.sum():4d} AUC={auc_all:.3f} within-slot={auc_slot}", flush=True)

    mean_auc = float(np.mean(aucs)) if aucs else 0.0
    mean_lift = float(np.mean(within_lifts)) if within_lifts else 0.0
    go = mean_auc >= 0.65 and mean_lift > 0.03
    report["gate"] = {
        "mean_auc_overall": round(mean_auc, 4),
        "mean_within_slot_lift": round(mean_lift, 4),
        "verdict": "GO" if go else "NO-GO",
        "arm": "GLCM+HSV classical texture, logistic",
        "baseline_frozen_embedding_mean_auc": 0.5597,
        "elapsed_s": round(time.time() - t0, 1),
    }
    blob = json.dumps(report, indent=1)
    print(blob, flush=True)
    Path("/content/probes_fabric_glcm_eval.json").write_text(blob)
    print("EVAL_B64:" + base64.b64encode(blob.encode()).decode(), flush=True)


if __name__ == "__main__":
    main()
