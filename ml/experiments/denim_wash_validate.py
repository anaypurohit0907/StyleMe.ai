#!/usr/bin/env python3
"""
T-153 — real-crop signal validation for denimRead (per PR #30 review hold).

Joins flywheel Polyvore crops (ml/data/flywheel/polyvore/crops/<item_id>.jpg)
to owj_items.parquet text labels, runs the EXACT denimRead math ported from
packages/engine/src/fabric.ts (median-V wash bands, Sobel-L1 edge density
calibrated /0.9), and reports:
  - wash band agreement on light/dark-labeled denim items
  - distress separation (ripped/distressed vs raw/clean) + ROC AUC
  - full-frame vs center-75% variants (white-background bias measured,
    mirroring the production JPEG path where no alpha mask exists)

Light local compute (PIL + numpy over a few hundred 256px crops).
  python3 ml/experiments/denim_wash_validate.py
"""
import json
import re
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from PIL import Image

FLYWHEEL = Path("ml/data/flywheel/polyvore/crops")
ITEMS = Path("ml/raw/polyvore/owj_items.parquet")

# label regexes (title + description)
LIGHT = re.compile(r"light[\s-]?wash|light[\s-]?blue|bleached", re.I)
DARK = re.compile(r"dark[\s-]?wash|dark[\s-]?denim|raw[\s-]?denim|indigo", re.I)
DISTRESSED = re.compile(r"distress|ripped|destroyed|frayed|shredded", re.I)
CLEAN = re.compile(r"raw\b|clean|non[\s-]?distress", re.I)
DENIM_ITEM = re.compile(r"jean|denim", re.I)

def rgb_to_hsv_v(r, g, b):
    r, g, b = r / 255.0, g / 255.0, b / 255.0
    mx, mn = max(r, g, b), min(r, g, b)
    d = mx - mn
    s = 0.0 if mx == 0 else d / mx
    return mx, s  # (value, sat) — only V needed for banding

def sobel_l1(gray):
    gx = np.zeros_like(gray)
    gy = np.zeros_like(gray)
    gx[1:-1, 1:-1] = (
        gray[:-2, 2:] + 2 * gray[1:-1, 2:] + gray[2:, 2:]
        - gray[:-2, :-2] - 2 * gray[1:-1, :-2] - gray[2:, :-2]
    )
    gy[1:-1, 1:-1] = (
        gray[2:, :-2] + 2 * gray[2:, 1:-1] + gray[2:, 2:]
        - gray[:-2, :-2] - 2 * gray[:-2, 1:-1] - gray[:-2, 2:]
    )
    mag = np.abs(gx) + np.abs(gy)
    interior = mag[1:-1, 1:-1]
    return (interior > 255).sum(), interior.size

def denim_read(img_rgb):
    """Port of fabric.ts denimRead — full-frame (no alpha in production JPEGs)."""
    a = img_rgb.astype(np.float64)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx = np.maximum(np.maximum(r, g), b)
    vs = np.sort(mx.flatten() / 255.0)
    median_v = float(vs[len(vs) // 2])
    wash = "dark" if median_v < 0.35 else "medium" if median_v < 0.62 else "light"
    # TS gray: (19595r + 38470g + 7471b + 32768) / 65536
    gray = (19595 * r + 38470 * g + 7471 * b + 32768) / 65536
    edges, interior = sobel_l1(gray)
    distress = min(1.0, edges / interior / 0.9) if interior >= 32 else None
    return wash, median_v, distress

def center75(img):
    w, h = img.size
    return img.crop((int(w * .125), int(h * .125), int(w * .875), int(h * .875)))

def main():
    items = pd.read_parquet(ITEMS, columns=["item_id", "title", "description", "category"])
    have = items[items.item_id.astype(str).isin(
        p.stem for p in FLYWHEEL.glob("*.jpg")
    )].copy()
    have["text"] = (have.title.fillna("") + " " + have.description.fillna("")).str.lower()
    denim = have[have.text.str.contains(DENIM_ITEM) | have.category.str.contains(DENIM_ITEM, case=False, na=False)]
    print(f"items joined: {len(have)}, denim-text items with crops: {len(denim)}")

    rows = []
    for _, it in denim.iterrows():
        p = FLYWHEEL / f"{it.item_id}.jpg"
        if not p.exists():
            continue
        img = Image.open(p).convert("RGB")
        w_full, mv_full, d_full = denim_read(np.asarray(img))
        w_c, mv_c, d_c = denim_read(np.asarray(center75(img)))
        light, dark = bool(LIGHT.search(it.text)), bool(DARK.search(it.text))
        rows.append(dict(
            item_id=it.item_id, text=it.text[:60],
            light=light, dark=dark,
            distressed=bool(DISTRESSED.search(it.text)), clean=bool(CLEAN.search(it.text)),
            wash_full=w_full, mv_full=round(mv_full, 3), distress_full=d_full,
            wash_c=w_c, mv_c=round(mv_c, 3), distress_c=d_c,
        ))
    df = pd.DataFrame(rows)
    print(f"readable denim crops: {len(df)}")
    out = {}

    def band_agree(key):
        lit = df[df.light & ~df.dark]
        drk = df[df.dark & ~df.light]
        if key == "full":
            lw = lit.wash_full.value_counts(normalize=True).to_dict()
            dw = drk.wash_full.value_counts(normalize=True).to_dict()
        else:
            lw = lit.wash_c.value_counts(normalize=True).to_dict()
            dw = drk.wash_c.value_counts(normalize=True).to_dict()
        return lw, dw, len(lit), len(drk)

    for key in ("full", "center75"):
        lw, dw, n_l, n_d = band_agree("full" if key == "full" else "c")
        out[f"light_labels n={n_l}"] = {k: round(v, 2) for k, v in lw.items()}
        out[f"dark_labels n={n_d}"] = {k: round(v, 2) for k, v in dw.items()}

        dis = df[df.distressed]
        cln = df[df.clean & ~df.distressed]
        dv = "distress_full" if key == "full" else "distress_c"
        if len(dis) >= 5 and len(cln) >= 5:
            a = dis[dv].astype(float).values
            b_ = cln[dv].astype(float).values
            # AUC (ripped ranked above clean)
            n_pos, n_neg = len(a), len(b_)
            wins = sum((x > y) for x in a for y in b_) + 0.5 * sum(x == y for x in a for y in b_)
            auc = wins / (n_pos * n_neg)
            out[f"{key}: distress AUC (n_dis={n_pos}, n_clean={n_neg})"] = round(auc, 3)
            out[f"{key}: mean distress ripped vs clean"] = (round(a.mean(), 2), round(b_.mean(), 2))

    out["distress>=0.5 hit rate on ripped-labeled"] = round(
        (df[df.distressed].distress_full >= 0.5).mean(), 2
    ) if len(df[df.distressed]) else "n/a"
    out["distress>=0.5 false rate on clean-labeled"] = round(
        (df[df.clean & ~df.distressed].distress_full >= 0.5).mean(), 2
    ) if len(df[df.clean & ~df.distressed]) else "n/a"

    print(json.dumps(out, indent=1))
    df.to_csv("ml/artifacts/denim_validate_rows.csv", index=False)
    Path("ml/artifacts").mkdir(exist_ok=True)
    print("rows -> ml/artifacts/denim_validate_rows.csv")

if __name__ == "__main__":
    sys.exit(main())
