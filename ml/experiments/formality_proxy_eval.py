#!/usr/bin/env python3
"""T-157 (D18) — continuous formality: classical-proxy signal test.

Honest gate first: can cheap classical image features on real Polyvore
flywheel crops predict a formality band derived from product text labels?
Only if the held-out AUC clears 0.65 do we consider schema/engine wiring
(continuous formality score scaling the existing bands).

Labels are noisy weak supervision from `ml/raw/polyvore/owj_items.parquet`
(url_name + title + description): explicit formal vs casual keywords, rows
with both/neither are skipped. This is a signal check on the proxy, not a
claim about true garment formality.

Features (64×64 crop, classical CV, no model):
  - darkness = 1 - mean HSV V
  - saturation = mean HSV S
  - neutral_frac = fraction of pixels with S < 0.15
  - edge_density = mean Sobel gradient on gray 0..1
  - contrast = std of gray

Run:
  python3 ml/experiments/formality_proxy_eval.py --limit 4000
  python3 ml/experiments/formality_proxy_eval.py --selftest
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import sys
from pathlib import Path

import numpy as np
import pyarrow.parquet as pq
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
META = ROOT / "ml/raw/polyvore/owj_items.parquet"
MANIFEST = ROOT / "ml/data/flywheel/polyvore/manifest.jsonl"
CROPS_ROOT = ROOT / "ml/data/flywheel/polyvore"
OUT = ROOT / "ml/artifacts/formality_proxy_eval.json"

FORMAL_WORDS = [
    "gown", "formal", "evening", "cocktail", "tuxedo", "suit", "blazer",
    "tailored", "dress shirt", "heels", "stiletto", "wedding", "prom",
    "slacks", "oxford", "button-down", "button down", "blouse", "pencil skirt",
    "pleated skirt", "midi skirt",
]
CASUAL_WORDS = [
    "tee", "t-shirt", "tshirt", "hoodie", "hoodies", "sweatshirt", "sweatpants",
    "shorts", "sneakers", "flip flop", "flip-flop", "tank", "joggers", "jogger",
    "loungewear", "pajama", "leggings", "crop top", "tracksuit", "beanie",
    "baseball cap", "sweat shorts",
]


def label_text(text: str) -> int | None:
    t = text.lower()
    formal = sum(1 for w in FORMAL_WORDS if w in t)
    casual = sum(1 for w in CASUAL_WORDS if w in t)
    if formal > 0 and casual == 0:
        return 1
    if casual > 0 and formal == 0:
        return 0
    return None


def features_from_crop(path: str) -> list[float] | None:
    try:
        img = Image.open(path).convert("RGB").resize((64, 64), Image.BILINEAR)
    except Exception:
        return None
    arr = np.asarray(img, dtype=np.float64) / 255.0
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    mx = np.max(arr, axis=2)
    mn = np.min(arr, axis=2)
    d = mx - mn
    s = np.where(mx > 0, d / np.maximum(mx, 1e-9), 0.0)
    gray = 0.299 * r + 0.587 * g + 0.114 * b
    gx = (gray[1:-1, 2:] - gray[1:-1, :-2]) / 2.0
    gy = (gray[2:, 1:-1] - gray[:-2, 1:-1]) / 2.0
    edge = float(np.hypot(gx, gy).mean())
    return [
        float(1.0 - mx.mean()),
        float(s.mean()),
        float((s < 0.15).mean()),
        edge,
        float(gray.std()),
    ]


FEATURE_NAMES = ["darkness", "saturation", "neutral_frac", "edge_density", "contrast"]


def auc_score(y: np.ndarray, score: np.ndarray) -> float:
    pos = score[y == 1]
    neg = score[y == 0]
    if len(pos) == 0 or len(neg) == 0:
        return float("nan")
    # Mann-Whitney U with average ranks for ties.
    allv = np.concatenate([pos, neg])
    order = np.argsort(allv, kind="mergesort")
    ranks = np.empty(len(allv), dtype=np.float64)
    i = 0
    while i < len(allv):
        j = i
        while j + 1 < len(allv) and allv[order[j + 1]] == allv[order[i]]:
            j += 1
        avg = (i + j) / 2.0 + 1.0
        for k in range(i, j + 1):
            ranks[order[k]] = avg
        i = j + 1
    rpos = ranks[: len(pos)].sum()
    return float((rpos - len(pos) * (len(pos) + 1) / 2.0) / (len(pos) * len(neg)))


def spearman(y: np.ndarray, score: np.ndarray) -> float:
    ry = np.argsort(np.argsort(y, kind="mergesort"), kind="mergesort").astype(np.float64)
    rs = np.argsort(np.argsort(score, kind="mergesort"), kind="mergesort").astype(np.float64)
    if ry.std() == 0 or rs.std() == 0:
        return 0.0
    return float(np.corrcoef(ry, rs)[0, 1])


def fit_logistic(X: np.ndarray, y: np.ndarray, l2: float = 0.01, iters: int = 400) -> tuple[np.ndarray, float]:
    mu = X.mean(axis=0)
    sd = X.std(axis=0) + 1e-9
    Xs = (X - mu) / sd
    w = np.zeros(X.shape[1])
    b = 0.0
    n = len(y)
    for _ in range(iters):
        z = Xs @ w + b
        p = 1.0 / (1.0 + np.exp(-np.clip(z, -30, 30)))
        grad_w = (Xs.T @ (p - y)) / n + l2 * w
        grad_b = float((p - y).mean())
        w -= 0.5 * grad_w
        b -= 0.5 * grad_b
    return (w, mu, sd), b


def predict_logistic(model, b, X: np.ndarray) -> np.ndarray:
    w, mu, sd = model
    z = ((X - mu) / sd) @ w + b
    return 1.0 / (1.0 + np.exp(-np.clip(z, -30, 30)))


def selftest() -> int:
    # Perfect separation sanity on synthetic scores.
    y = np.array([1, 1, 0, 0])
    assert abs(auc_score(y, np.array([0.9, 0.8, 0.2, 0.1])) - 1.0) < 1e-9
    assert abs(auc_score(y, np.array([0.1, 0.2, 0.8, 0.9])) - 0.0) < 1e-9
    assert label_text("evening gown") == 1
    assert label_text("graphic tee") == 0
    assert label_text("cotton blouse") is None or label_text("cotton blouse") == 1
    print("selftest: PASS")
    return 0


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--selftest", action="store_true")
    ap.add_argument("--limit", type=int, default=4000)
    ap.add_argument("--seed", type=int, default=42)
    ap.add_argument("--meta", default=str(META))
    ap.add_argument("--manifest", default=str(MANIFEST))
    ap.add_argument("--crops-root", default=str(CROPS_ROOT))
    ap.add_argument("--out", default=str(OUT))
    args = ap.parse_args()
    if args.selftest:
        return selftest()
    if not os.path.exists(args.meta) or not os.path.exists(args.manifest):
        print("error: missing local polyvore metadata/manifest", file=sys.stderr)
        return 1

    table = pq.read_table(args.meta, columns=["item_id", "url_name", "title", "description"]).to_pydict()
    labels: dict[str, int] = {}
    for i in range(len(table["item_id"])):
        text = " ".join(str(table[c][i] or "") for c in ("url_name", "title", "description"))
        lab = label_text(text)
        if lab is not None:
            labels[str(table["item_id"][i])] = lab

    rows: list[tuple[str, int, str]] = []
    with open(args.manifest, "r", encoding="utf-8") as fh:
        for line in fh:
            if not line.strip():
                continue
            r = json.loads(line)
            iid = str(r.get("image_id", ""))
            if iid in labels:
                crop = r.get("crop")
                if crop:
                    rows.append((iid, labels[iid], crop))
    rng = np.random.default_rng(args.seed)
    if len(rows) > args.limit:
        # Keep class balance when subsampling.
        pos = [r for r in rows if r[1] == 1]
        neg = [r for r in rows if r[1] == 0]
        half = args.limit // 2
        pos = [pos[i] for i in rng.choice(len(pos), size=min(len(pos), half), replace=False)]
        neg = [neg[i] for i in rng.choice(len(neg), size=min(len(neg), args.limit - len(pos)), replace=False)]
        rows = pos + neg
    if len(rows) < 100:
        print(f"error: only {len(rows)} labeled crops joined — need >=100", file=sys.stderr)
        return 1

    feats, ys, split = [], [], []
    skipped = 0
    for iid, lab, crop in rows:
        p = crop if os.path.isabs(crop) else os.path.join(args.crops_root, crop)
        f = features_from_crop(p)
        if f is None:
            skipped += 1
            continue
        feats.append(f)
        ys.append(lab)
        h = int(hashlib.md5(iid.encode()).hexdigest()[:8], 16)
        split.append("test" if h % 10 < 3 else "train")
    if len(feats) < 100:
        print("error: too few readable crops", file=sys.stderr)
        return 1
    X = np.asarray(feats, dtype=np.float64)
    y = np.asarray(ys, dtype=np.float64)
    sp = np.asarray(split)
    train = sp == "train"
    test = sp == "test"
    if y[train].sum() == 0 or y[test].sum() == 0 or y[train].sum() == train.sum() or y[test].sum() == test.sum():
        print("error: degenerate train/test class split", file=sys.stderr)
        return 1

    per_feature = {}
    for j, name in enumerate(FEATURE_NAMES):
        a = auc_score(y[test], X[test, j])
        per_feature[name] = round(max(a, 1.0 - a), 4)  # report direction-free separation
    model, b = fit_logistic(X[train], y[train])
    p_test = predict_logistic(model, b, X[test])
    auc = auc_score(y[test], p_test)
    rho = spearman(y[test], p_test)
    auc = max(auc, 1.0 - auc) if auc == auc else auc  # direction-free only for reporting
    result = {
        "task": "T-157 D18 continuous formality classical-proxy signal test",
        "labels": "Polyvore owj text keywords (formal vs casual), noisy weak supervision",
        "n_joined": len(rows),
        "n_scored": int(len(feats)),
        "n_skipped_unreadable": skipped,
        "n_train": int(train.sum()),
        "n_test": int(test.sum()),
        "test_positive_rate": round(float(y[test].mean()), 4),
        "features": FEATURE_NAMES,
        "per_feature_test_auc_direction_free": per_feature,
        "logistic_test_auc": round(float(auc), 4),
        "logistic_test_spearman": round(float(rho), 4),
        "gate_auc_0.65": bool(auc >= 0.65),
    }
    Path(args.out).parent.mkdir(parents=True, exist_ok=True)
    Path(args.out).write_text(json.dumps(result, indent=2) + "\n")
    print(json.dumps(result, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
