#!/usr/bin/env python3
"""
Fabric GLCM/texture eval — T-107 Phase A step 3, arm (b), v2 spec.

Run on Colab (CPU runtime fine):
    GH_TOKEN=$(gh auth token) colab run --session wren-t107-glcm2 \
      --env GH_TOKEN=$(gh auth token) --timeout 3600 <abs>/ml/experiments/fabric_glcm_eval.py

v2 = parity spec (identical math implemented in packages/engine/src/fabric.ts):
  - area-average box resize (no PIL resize), 128px gray / 64px color
  - integer ITU-R 601-2 luma: L = (19595R + 38470G + 7471B + 32768) >> 16
  - 8-level quantize: L >> 5, clip 7
  - GLCM d=[1,2,4], 4 angles, symmetric+normed (skimage convention:
    offset_row = round(sin(a)*d), offset_col = round(cos(a)*d))
  - 6 props x (min, mean, max) over the 12 slices; correlation div0 -> 0
  - HSV = standard max/min formula (hue deg/360, s, v), moments mean/std/E[(x-u)^3]
Gate identical to v1: mean one-vs-rest AUC >= 0.65 + within-slot lift > 0.03.
"""
from __future__ import annotations

import base64
import json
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


# ---------------------------------------------------------------- v2 features

def box_resize(rgb: np.ndarray, dw: int, dh: int) -> np.ndarray:
    """Area-average downscale via pixel-center coverage (float64 accumulators).

    rgb: (h, w, 3) uint8 or float. Every dst cell averages ALL source pixels
    whose centers fall inside it — identical math to the TS implementation.
    """
    h, w = rgb.shape[0], rgb.shape[1]
    xs = (np.arange(dw, dtype=np.float64) + 0.5) * (w / dw)
    ys = (np.arange(dh, dtype=np.float64) + 0.5) * (h / dh)
    x0s = np.floor(xs - w / (2 * dw)).clip(0, w).astype(int)
    x1s = np.ceil(xs + w / (2 * dw)).clip(0, w).astype(int)
    y0s = np.floor(ys - h / (2 * dh)).clip(0, h).astype(int)
    y1s = np.ceil(ys + h / (2 * dh)).clip(0, h).astype(int)
    out = np.zeros((dh, dw, rgb.shape[2]), dtype=np.float64)
    acc = np.zeros((dh, dw, 1), dtype=np.float64)
    for dy in range(dh):
        y0, y1 = y0s[dy], y1s[dy]
        for dx in range(dw):
            x0, x1 = x0s[dx], x1s[dx]
            cell = rgb[y0:y1, x0:x1]
            out[dy, dx] = cell.reshape(-1, rgb.shape[2]).sum(axis=0)
            acc[dy, dx] = cell.shape[0] * cell.shape[1]
    return out / acc


def rgb_to_hsv_vec(rgb01: np.ndarray) -> np.ndarray:
    """Standard max/min HSV: h = degrees/360 in 0..1, s = d/max, v = max.

    Mirrors the tagger's rgbToHsv (apps/mobile/src/lib/onnx-tagger.ts) and
    packages/engine/src/fabric.ts exactly, incl. the hue-sector formula.
    """
    r, g, b = rgb01[..., 0], rgb01[..., 1], rgb01[..., 2]
    mx = np.maximum(np.maximum(r, g), b)
    mn = np.minimum(np.minimum(r, g), b)
    d = mx - mn
    h = np.zeros_like(mx)
    m3 = d > 0
    is_r = (mx == r) & m3
    is_g = (mx == g) & m3 & ~is_r
    is_b = m3 & ~is_r & ~is_g
    h = np.where(is_r, ((g - b) / d + np.where(g < b, 6.0, 0.0)) * 60.0, h)
    h = np.where(is_g, (b - r) / d * 60.0 + 120.0, h)
    h = np.where(is_b, (r - g) / d * 60.0 + 240.0, h)
    s = np.where(mx > 0, d / np.where(mx > 0, mx, 1.0), 0.0)
    return np.stack([h / 360.0, s, mx], axis=-1)


def glcm_matrix(gray: np.ndarray, distance: int, angle: float) -> np.ndarray:
    """8x8 co-occurrence counts, skimage offset convention, then symmetric+normed."""
    off_r = int(round(np.sin(angle) * distance))
    off_c = int(round(np.cos(angle) * distance))
    h, w = gray.shape
    r0, r1 = max(0, -off_r), min(h, h - off_r)
    c0, c1 = max(0, -off_c), min(w, w - off_c)
    a = gray[r0:r1, c0:c1]
    b = gray[r0 + off_r : r1 + off_r, c0 + off_c : c1 + off_c]
    P = np.zeros((8, 8), dtype=np.float64)
    np.add.at(P, (a.ravel(), b.ravel()), 1.0)
    P = P + P.T
    s = P.sum()
    return P / s if s > 0 else P


PROP_STATS_CACHE: dict[str, np.ndarray] = {}


def glcm_props(P: np.ndarray) -> dict[str, float]:
    i = np.arange(8.0)
    I, J = np.meshgrid(i, i, indexing="ij")
    diff = I - J
    ad = np.abs(diff)
    out = {
        "contrast": float((P * diff * diff).sum()),
        "dissimilarity": float((P * ad).sum()),
        "homogeneity": float((P / (1.0 + diff * diff)).sum()),
        "ASM": float((P * P).sum()),
    }
    out["energy"] = float(np.sqrt(max(out["ASM"], 0.0)))
    Px = P.sum(axis=1)
    mu_x = float((Px * i).sum())
    Py = P.sum(axis=0)
    mu_y = float((Py * i).sum())
    sig_x = float(np.sqrt((Px * (i - mu_x) ** 2).sum()))
    sig_y = float(np.sqrt((Py * (i - mu_y) ** 2).sum()))
    denom = sig_x * sig_y
    out["correlation"] = float(((I - mu_x) * (J - mu_y) * P).sum() / denom) if denom > 0 else 0.0
    return out


ANGLES = [0.0, np.pi / 4, np.pi / 2, 3 * np.pi / 4]
DISTANCES = [1, 2, 4]


def fabric_features(rgb: np.ndarray) -> np.ndarray:
    """rgb: (h, w, 3) uint8 array -> 27-dim v2 feature vector (18 GLCM + 9 HSV; parity with packages/engine/src/fabric.ts)."""
    gray128 = box_resize(rgb.astype(np.float64), 128, 128)
    # integer-luma formula applied to area-averaged pixels (v2 definition):
    # L = (19595R + 38470G + 7471B + 32768) / 65536, then floor + quantize.
    L = (19595.0 * gray128[..., 0] + 38470.0 * gray128[..., 1] + 7471.0 * gray128[..., 2] + 32768.0) / 65536.0
    g = np.clip(np.floor(L), 0, 255).astype(np.uint8) >> 5
    g = np.minimum(g, 7)

    feats: list[float] = []
    props = {p: [] for p in ("contrast", "dissimilarity", "homogeneity", "ASM", "energy", "correlation")}
    for d in DISTANCES:
        for a in ANGLES:
            P = glcm_matrix(g, d, a)
            pv = glcm_props(P)
            for p in props:
                props[p].append(pv[p])
    for p in ("contrast", "dissimilarity", "homogeneity", "ASM", "energy", "correlation"):
        v = np.array(props[p])
        feats.extend([float(v.min()), float(v.mean()), float(v.max())])

    hsv = rgb_to_hsv_vec(box_resize(rgb.astype(np.float64), 64, 64) / 255.0)
    for ch in range(3):
        c = hsv[..., ch].ravel()
        mu = float(c.mean())
        feats.extend([mu, float(c.std()), float(((c - mu) ** 3).mean())])
    return np.array(feats, dtype=np.float64)


def main() -> None:
    t0 = time.time()
    pip_install()
    from datasets import load_dataset
    from sklearn.linear_model import LogisticRegression
    from sklearn.metrics import roc_auc_score
    from sklearn.model_selection import StratifiedKFold
    from sklearn.preprocessing import StandardScaler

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
        rgb = np.asarray(img.convert("RGB"))
        feats.append(fabric_features(rgb))
        labels.append(label)
        slots.append(slot_of(str(row.get("category") or "")))
        if len(feats) % 100 == 0:
            print(f"seen={n_seen} feat={len(feats)} {time.time()-t0:.0f}s", flush=True)

    keep = [c for c in FABRIC_CLASSES if per_class[c] >= MIN_PER_CLASS]
    X = np.stack(feats)
    y_arr, slot_arr = np.array(labels), np.array(slots)
    m = np.isin(y_arr, keep + ["__none__"])
    X, y_arr, slot_arr = X[m], y_arr[m], slot_arr[m]
    X = StandardScaler().fit_transform(X)
    print(f"features {X.shape}, classes kept: {keep}", flush=True)

    report: dict = {"spec": "v2-parity", "n_items": int(len(y_arr)), "class_counts": per_class, "classes": {}}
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
        "arm": "GLCM+HSV classical texture v2-parity spec, logistic",
        "baseline_frozen_embedding_mean_auc": 0.5597,
        "elapsed_s": round(time.time() - t0, 1),
    }
    blob = json.dumps(report, indent=1)
    print(blob, flush=True)
    Path("/content/probes_fabric_glcm2_eval.json").write_text(blob)
    print("EVAL_B64:" + base64.b64encode(blob.encode()).decode(), flush=True)


if __name__ == "__main__":
    main()
