#!/usr/bin/env python3
"""
Export the T-107 fabric GLCM classifier as pure-TS constants (v2 parity spec).

    GH_TOKEN=$(gh auth token) colab run --session wren-t107-export2 \
      --env GH_TOKEN=$(gh auth token) --timeout 3600 \
      <abs>/ml/experiments/train_fabric_glcm_export.py

v2 spec == ml/experiments/fabric_glcm_eval.py == packages/engine/src/fabric.ts.
This file duplicates the feature block deliberately (single-file Colab runs);
keep the three copies in lockstep or re-export breaks parity.

Prints: FIXTURE_B64 (python features of a deterministic LCG fixture, for the
TS parity test) and TS_B64 (the weights file). Held-out mean OvR AUC must
clear 0.65 or the export aborts.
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
MAX_PER_CLASS = 900
MIN_PER_CLASS = 200
MAX_NEGATIVES = 4000
MAX_ROWS_SEEN = 45000

FABRIC_CLASSES = [
    "leather", "denim", "silk", "wool", "cotton", "suede",
    "knit", "lace", "velvet", "linen", "chiffon", "canvas",
]

# ---------------------------------------------------------------- v2 features


def box_resize(rgb: np.ndarray, dw: int, dh: int) -> np.ndarray:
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


def glcm_props(P: np.ndarray) -> dict:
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
    gray128 = box_resize(rgb.astype(np.float64), 128, 128)
    L = (19595.0 * gray128[..., 0] + 38470.0 * gray128[..., 1] + 7471.0 * gray128[..., 2] + 32768.0) / 65536.0
    g = np.minimum(np.clip(np.floor(L), 0, 255).astype(np.uint8) >> 5, 7)
    feats: list[float] = []
    props = {p: [] for p in ("contrast", "dissimilarity", "homogeneity", "ASM", "energy", "correlation")}
    for d in DISTANCES:
        for a in ANGLES:
            pv = glcm_props(glcm_matrix(g, d, a))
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


def lcg_fixture() -> np.ndarray:
    """Deterministic 96x96 RGB fixture (LCG shared with the TS parity test)."""
    x = SEED
    rgb = np.zeros((96, 96, 3), dtype=np.uint8)
    for r in range(96):
        for c in range(96):
            for ch in range(3):
                x = (1103515245 * x + 12345) % (2**31)
                rgb[r, c, ch] = x % 256
    return rgb


def pip_install() -> None:
    subprocess.run(
        [sys.executable, "-m", "pip", "install", "-q", "datasets", "scikit-learn", "pillow"],
        check=True,
    )


def main() -> None:
    t0 = time.time()
    fixt = fabric_features(lcg_fixture())
    print("FIXTURE_B64:" + base64.b64encode(json.dumps([round(v, 12) for v in fixt.tolist()]).encode()).decode(), flush=True)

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
        X.append(fabric_features(np.asarray(img.convert("RGB"))))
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

    spec = {
        "classes": [clf.classes_[i] for i in range(len(clf.classes_))],
        "featureCount": int(X_arr.shape[1]),
        "scalerMean": [round(float(v), 10) for v in scaler.mean_],
        "scalerScale": [round(float(v), 10) for v in scaler.scale_],
        "coef": [[round(float(v), 10) for v in row] for row in clf.coef_],
        "intercept": [round(float(v), 10) for v in clf.intercept_],
        "glcm": {"size": 128, "levels": 8, "distances": [1, 2, 4], "angles": [0.0, 0.7853981633974483, 1.5707963267948966, 2.356194490192345], "props": ["contrast", "dissimilarity", "homogeneity", "ASM", "energy", "correlation"], "stats": ["min", "mean", "max"]},
        "hsv": {"size": 64, "moments": ["mean", "std", "third"]},
        "heldOut": {"ovrAuc": ovr, "meanOvrAuc": round(mean_auc, 4), "accuracy": round(acc, 4), "n_test": int(len(te_i))},
        "trainCounts": {c: int(per_class[c]) for c in keep},
        "exportedAt": "2026-12-18",
    }
    ts = (
        "// T-107: fabric GLCM classifier (GLCM+HSV v2 features -> multinomial\n"
        f"// logistic). Held-out mean OvR AUC {mean_auc:.4f} (n={len(te_i)}). Do not\n"
        "// hand-edit; regenerate via ml/experiments/train_fabric_glcm_export.py.\n"
        "// Parity contract: packages/engine/src/fabric.ts must implement the v2\n"
        "// spec exactly (see the python feature module header).\n"
        "export const FABRIC_SPEC = " + json.dumps(spec, indent=1, separators=(",", ": ")) + " as const;\n"
    )
    print("TS_B64:" + base64.b64encode(ts.encode()).decode(), flush=True)
    Path("/content/fabric-glcm-weights.ts").write_text(ts)
    print(f"elapsed {time.time()-t0:.0f}s", flush=True)


if __name__ == "__main__":
    main()
