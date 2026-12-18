#!/usr/bin/env python3
"""
Export the T-107 fabric GLCM classifier as pure-TS constants.

    GH_TOKEN=$(gh auth token) colab run --session wren-t107-export \
      --env GH_TOKEN=$(gh auth token) --timeout 3600 \
      /abs/path/ml/experiments/train_fabric_glcm_export.py

Refits the GO eval (GLCM+HSV features -> multinomial logistic) on fresh full
staging, re-verifies held-out OvR AUC (gate 0.65), then prints the TS weights
file as base64: packages/engine/src/fabric-glcm-weights.ts
Do not hand-edit that file; regenerate via this script.
"""
from __future__ import annotations

import base64
import json
import subprocess
import sys
import time
from pathlib import Path

import numpy as np
from PIL import Image

SEED = 20261218
MAX_PER_CLASS = 900
MIN_PER_CLASS = 200
MAX_NEGATIVES = 4000
MAX_ROWS_SEEN = 45000

FABRIC_CLASSES = [
    "leather", "denim", "silk", "wool", "cotton", "suede",
    "knit", "lace", "velvet", "linen", "chiffon", "canvas",
]


def pip_install() -> None:
    subprocess.run(
        [sys.executable, "-m", "pip", "install", "-q", "datasets", "scikit-learn", "scikit-image", "pillow"],
        check=True,
    )


def glcm_features(img: Image.Image) -> np.ndarray:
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
    from sklearn.model_selection import train_test_split
    from sklearn.preprocessing import StandardScaler

    dd = load_dataset("Marqo/polyvore", streaming=True)
    split = next(iter(dd)) if hasattr(dd, "keys") else None
    ds = dd[split] if split else dd
    print(f"split={split}", flush=True)

    per_class: dict[str, int] = {c: 0 for c in FABRIC_CLASSES}
    X: list[np.ndarray] = []
    y: list[str] = []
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
        X.append(glcm_features(img))
        y.append(label)
        if len(X) % 500 == 0:
            print(f"staged={len(X)} {time.time()-t0:.0f}s", flush=True)

    keep = [c for c in FABRIC_CLASSES if per_class[c] >= MIN_PER_CLASS]
    classes = keep + ["__none__"]
    X_arr = np.stack(X)
    y_arr = np.array(y)
    m = np.isin(y_arr, classes)
    X_arr, y_arr = X_arr[m], y_arr[m]
    print(f"staged {X_arr.shape}, classes: {classes}", flush=True)

    idx = np.arange(len(y_arr))
    tr_i, te_i = train_test_split(idx, test_size=0.2, random_state=SEED, stratify=y_arr)

    scaler = StandardScaler().fit(X_arr[tr_i])
    clf = LogisticRegression(max_iter=4000, C=1.0).fit(scaler.transform(X_arr[tr_i]), y_arr[tr_i])

    # Held-out verification: OvR AUCs per fabric class (same metric as the eval)
    proba = clf.predict_proba(scaler.transform(X_arr[te_i]))
    cls_pos = {c: i for i, c in enumerate(clf.classes_)}
    y_te = y_arr[te_i]
    ovr = {}
    for cls in keep:
        ybin = (y_te == cls).astype(int)
        if ybin.sum() >= 40:
            ovr[cls] = round(float(roc_auc_score(ybin, proba[:, cls_pos[cls]])), 4)
    mean_auc = float(np.mean(list(ovr.values()))) if ovr else 0.0
    acc = float((proba.argmax(1) == [cls_pos[v] for v in y_te]).mean())
    print(f"held-out OvR AUCs: {ovr}", flush=True)
    print(f"mean OvR AUC={mean_auc:.4f} accuracy={acc:.4f}", flush=True)
    if mean_auc < 0.65:
        print("EXPORT ABORTED: refit below gate", flush=True)
        return

    # Export TS: constants + the feature spec for parity
    spec = {
        "classes": [clf.classes_[i] for i in range(len(clf.classes_))],
        "featureCount": int(X_arr.shape[1]),
        "scalerMean": [float(v) for v in scaler.mean_],
        "scalerScale": [float(v) for v in scaler.scale_],
        "coef": [[float(v) for v in row] for row in clf.coef_],
        "intercept": [float(v) for v in clf.intercept_],
        "glcm": {"size": 128, "levels": 8, "distances": [1, 2, 4], "angles": [0.0, 0.7853981633974483, 1.5707963267948966, 2.356194490192345], "props": ["contrast", "dissimilarity", "homogeneity", "ASM", "energy", "correlation"], "stats": ["min", "mean", "max"]},
        "hsv": {"size": 64, "moments": ["mean", "std", "skew"]},
        "heldOut": {"ovrAuc": ovr, "meanOvrAuc": round(mean_auc, 4), "accuracy": round(acc, 4), "n_test": int(len(te_i))},
        "trainCounts": {c: int(per_class[c]) for c in keep},
        "exportedAt": "2026-12-18",
    }
    ts = "// T-107: fabric GLCM classifier (GLCM+HSV features -> multinomial\n// logistic). Held-out mean OvR AUC {ma:.4f}. Do not hand-edit; regenerate via\n// ml/experiments/train_fabric_glcm_export.py.\nexport const FABRIC_SPEC = ".format(ma=mean_auc) + json.dumps(spec, indent=1, separators=(",", ": ")) + " as const;\n"
    print("TS_B64:" + base64.b64encode(ts.encode()).decode(), flush=True)
    Path("/content/fabric-glcm-weights.ts").write_text(ts)
    print(f"elapsed {time.time()-t0:.0f}s", flush=True)


if __name__ == "__main__":
    main()
