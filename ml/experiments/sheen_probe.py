#!/usr/bin/env python3
"""T-149 Phase A — sheen/luster signal validation (D9, PERCEPTION_DIMENSIONS P0 item 4).

Metric (task spec): specular ratio = P99(L) - median(L) over garment-mask pixels.
Premise check result: Fashionpedia's 128 fine attributes contain NO shiny/dull/
luster attribute (only metal/plastic/gem + distressed/washed/bead/rivet) — the
task's "Fashionpedia shiny/dull labels" validator does not exist. Pivot (logged
in the task file): validate against Polyvore text-mined sheen labels on the
segmented flywheel crops, same methodology as T-107's fabric probe.

Labels (owj_items.parquet text, T-094 corpus):
  POSITIVE (sheen words): satin, sequin, metallic, glitter, lam(e)é, patent
  NEGATIVE (matte words): cotton, wool, flannel, fleece, twill, canvas, corduroy

Masking: crops are JPEG composites over pure white (T-107 training
distribution) — no alpha. Mask = pixels with min(RGB) < 250 (non-background).
White/near-white garments break that mask, so items whose manifest `colors`
include white/cream/gray/beige are EXCLUDED from both classes. Luma (Rec.601)
stands in for L* at probe scale; noted honestly.

Run: python3 ml/experiments/sheen_probe.py [--max N]
Deterministic; reads local flywheel + parquet; writes ml/experiments/out/sheen_probe.json.
"""
import argparse
import json
import os
import random
import sys

import numpy as np
import pandas as pd
from PIL import Image

ROOT = os.environ.get("STYLEME_ROOT") or os.path.dirname(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
)
FLY = os.path.join(ROOT, "ml", "data", "flywheel", "polyvore")
OWJ = os.path.join(ROOT, "ml", "raw", "polyvore", "owj_items.parquet")
OUT_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
    "ml",
    "experiments",
    "out",
)

POS_WORDS = ["satin", "sequin", "metallic", "glitter", "lamé", "lame", "patent"]
NEG_WORDS = ["cotton", "wool", "flannel", "fleece", "twill", "canvas", "corduroy"]
LIGHT_COLORS = {"white", "cream", "beige", "gray", "grey", "silver", "ivory"}
IMG_SIZE = 128


def luma(img: np.ndarray) -> np.ndarray:
    r = img[..., 0].astype(np.float32)
    g = img[..., 1].astype(np.float32)
    b = img[..., 2].astype(np.float32)
    return 0.299 * r + 0.587 * g + 0.114 * b


def specular_ratio(path: str) -> dict | None:
    try:
        with Image.open(path) as im:
            im = im.convert("RGB").resize((IMG_SIZE, IMG_SIZE), Image.BILINEAR)
    except Exception:
        return None
    a = np.asarray(im)
    mask = a.min(axis=2) < 250
    if mask.sum() < IMG_SIZE * IMG_SIZE * 0.05:
        return None  # empty/near-empty crop
    L = luma(a)[mask]
    p99 = float(np.percentile(L, 99))
    med = float(np.median(L))
    return {"p99": p99, "median": med, "spec": p99 - med, "px": int(mask.sum())}


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--max", type=int, default=1500, help="cap per class")
    args = ap.parse_args()

    rng = random.Random(149)
    df = pd.read_parquet(OWJ)
    text = (
        df["url_name"].fillna("") + " " + df["title"].fillna("") + " " + df["description"].fillna("")
    ).str.lower()
    pos_ids = set(df.loc[text.str.contains("|".join(POS_WORDS), regex=True), "item_id"].astype(str))
    neg_ids = set(df.loc[text.str.contains("|".join(NEG_WORDS), regex=True), "item_id"].astype(str))
    neg_ids -= pos_ids  # a "satin cotton blend" is positive; never count as matte

    rows = []
    with open(os.path.join(FLY, "manifest.jsonl")) as f:
        for line in f:
            try:
                m = json.loads(line)
            except json.JSONDecodeError:
                continue
            if m.get("colors") and any(c.lower() in LIGHT_COLORS for c in m["colors"]):
                continue
            iid = str(m.get("image_id", ""))
            if iid in pos_ids:
                rows.append((m, "pos"))
            elif iid in neg_ids:
                rows.append((m, "neg"))

    pos = [r for r in rows if r[1] == "pos"]
    neg = [r for r in rows if r[1] == "neg"]
    rng.shuffle(pos)
    rng.shuffle(neg)
    pos, neg = pos[: args.max], neg[: args.max]
    print(f"flywheel items: pos={len(pos)} neg={len(neg)} (light-color items excluded)")

    feats = {"pos": [], "neg": []}
    for m, cls in pos + neg:
        r = specular_ratio(os.path.join(FLY, m["crop"]))
        if r:
            feats[cls].append(r)

    P = np.array([x["spec"] for x in feats["pos"]])
    N = np.array([x["spec"] for x in feats["neg"]])
    print(f"scored: pos={len(P)} neg={len(N)}")
    if len(P) < 30 or len(N) < 30:
        print("VERDICT: INSUFFICIENT DATA")
        sys.exit(0)

    # AUC (Mann-Whitney): P(spec_pos > spec_neg) + 0.5*ties
    gt = (P[:, None] > N[None, :]).sum()
    eq = (P[:, None] == N[None, :]).sum()
    auc = (gt + 0.5 * eq) / (len(P) * len(N))
    gate = 0.65  # same probe discipline as T-107 Phase A
    verdict = "GO" if auc >= gate else "NO-GO"
    print(f"\nspecular ratio: pos median {np.median(P):.1f} vs neg median {np.median(N):.1f}")
    print(f"AUC = {auc:.4f}  (gate {gate})  -> {verdict}")

    # band cutoffs on the marginals (if GO)
    if verdict == "GO":
        # Equal-error point between the two distributions.
        allv = np.concatenate([P, N])
        thr = float(np.percentile(allv, 90))
        print(f"exploratory matte/satin cutoff ~ P90 of pooled = {thr:.1f} luma units")

    out = {
        "task": "T-149",
        "validator": "polyvore-text-sheen (fashionpedia shiny/dull attrs do not exist — premise corrected)",
        "n_pos": len(P),
        "n_neg": len(N),
        "auc": round(float(auc), 4),
        "gate": gate,
        "verdict": verdict,
        "pos_median": round(float(np.median(P)), 2),
        "neg_median": round(float(np.median(N)), 2),
        "pos": [round(float(x), 2) for x in P[:200]],
        "neg": [round(float(x), 2) for x in N[:200]],
    }
    os.makedirs(OUT_DIR, exist_ok=True)
    with open(os.path.join(OUT_DIR, "sheen_probe.json"), "w") as f:
        json.dump(out, f, indent=1)
    print("wrote ml/experiments/out/sheen_probe.json")


if __name__ == "__main__":
    main()
