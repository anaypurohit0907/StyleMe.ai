#!/usr/bin/env python3
"""T-092 — derive garment colours for Fashionpedia street annotations.

Fashionpedia's filtered annotations carry category + pattern/silhouette
attributes but no colour labels. The HF image parquet holds the original
flickr image bytes; this helper masks each garment annotation with its
segmentation polygon, takes the median RGB of the masked pixels, and maps
it to the StyleMe 16-colour palette (PALETTE anchors from
`packages/engine/src/color.ts`, nearest in Lab/D65).

Inputs (both gitignored under ml/raw/fashionpedia/):
  test.json    Kaggle tpgd01/fashionpedia-filter-attributes :: fashionpedia/fashionpedia/test.json
  val.parquet  HF sandrocaseiro/fashionpedia :: data/val-00000-of-00001-f915eb4a6ec8c97e.parquet

Output:
  ml/raw/fashionpedia/ann_colors.json  { image_id: { ann_id: { color, rgb, labDist, px } } }

This is an exploratory priors extractor, not a production colour model —
the recommendation report records the accuracy caveat (median RGB over
street lighting, pattern mixes, occlusion).
"""
from __future__ import annotations

import io
import json
import math
import os
from collections import defaultdict

import numpy as np
import pyarrow.parquet as pq
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RAW = os.path.join(ROOT, "ml", "raw", "fashionpedia")
ANN = os.path.join(RAW, "test.json")
IMG = os.path.join(RAW, "val.parquet")
OUT = os.path.join(RAW, "ann_colors.json")

# Mirror of PALETTE in packages/engine/src/color.ts: (h, s, l).
PALETTE = {
    "black": (0, 0.0, 0.06),
    "white": (0, 0.0, 0.97),
    "cream": (45, 0.55, 0.92),
    "grey": (0, 0.0, 0.50),
    "navy": (220, 0.60, 0.20),
    "tan": (35, 0.45, 0.65),
    "brown": (25, 0.40, 0.30),
    "red": (0, 0.75, 0.45),
    "orange": (28, 0.80, 0.55),
    "yellow": (48, 0.85, 0.55),
    "green": (130, 0.45, 0.38),
    "teal": (185, 0.55, 0.35),
    "blue": (215, 0.70, 0.45),
    "purple": (270, 0.45, 0.42),
    "pink": (340, 0.60, 0.70),
    "rust": (18, 0.60, 0.42),
}

PARTS = {"garment parts", "closures", "decorations"}


def hsl_to_rgb(h: float, s: float, l: float) -> tuple[float, float, float]:
    c = (1 - abs(2 * l - 1)) * s
    hp = (h % 360) / 60.0
    x = c * (1 - abs(hp % 2 - 1))
    m = l - c / 2
    if hp < 1:
        r, g, b = c, x, 0
    elif hp < 2:
        r, g, b = x, c, 0
    elif hp < 3:
        r, g, b = 0, c, x
    elif hp < 4:
        r, g, b = 0, x, c
    elif hp < 5:
        r, g, b = x, 0, c
    else:
        r, g, b = c, 0, x
    return ((r + m) * 255.0, (g + m) * 255.0, (b + m) * 255.0)


def srgb_to_lab(rgb: tuple[float, float, float]) -> tuple[float, float, float]:
    def lin(v: float) -> float:
        v = v / 255.0
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4

    r, g, b = lin(rgb[0]), lin(rgb[1]), lin(rgb[2])
    x = (r * 0.4124564 + g * 0.3575761 + b * 0.1804375) / 0.95047
    y = (r * 0.2126729 + g * 0.7151522 + b * 0.0721750) / 1.0
    z = (r * 0.0193339 + g * 0.1191920 + b * 0.9503041) / 1.08883

    def f(t: float) -> float:
        return t ** (1 / 3) if t > 0.008856 else 7.787 * t + 16 / 116

    fx, fy, fz = f(x), f(y), f(z)
    return (116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz))


ANCHORS = {name: srgb_to_lab(hsl_to_rgb(*hsl)) for name, hsl in PALETTE.items()}


def nearest_color(rgb: tuple[float, float, float]) -> tuple[str, float]:
    lab = srgb_to_lab(rgb)
    best = None
    best_d = 1e9
    for name, a in ANCHORS.items():
        d = math.sqrt(sum((lab[i] - a[i]) ** 2 for i in range(3)))
        if d < best_d:
            best, best_d = name, d
    assert best is not None
    return best, round(best_d, 2)


def load_images() -> dict[int, bytes]:
    tbl = pq.read_table(IMG)
    cols = tbl.column_names
    if "image_id" not in cols or "image" not in cols:
        raise SystemExit(f"unexpected parquet columns: {cols}")
    ids = tbl["image_id"].to_pylist()
    imgs = tbl["image"].to_pylist()
    out: dict[int, bytes] = {}
    for iid, img in zip(ids, imgs):
        if isinstance(img, dict):
            data = img.get("bytes")
        else:
            data = img
        if data is None:
            continue
        out[int(iid)] = data
    return out


def main() -> None:
    ann = json.load(open(ANN))
    cats = {c["id"]: c for c in ann["categories"]}
    images = {int(im["id"]): im for im in ann["images"]}
    by_image: dict[int, list[dict]] = defaultdict(list)
    for a in ann["annotations"]:
        c = cats[a["category_id"]]
        if c["supercategory"] in PARTS:
            continue
        by_image[int(a["image_id"])].append(a)

    raw_imgs = load_images()
    common = set(by_image) & set(raw_imgs)
    print(
        f"annotations images={len(by_image)} parquet images={len(raw_imgs)} "
        f"matched={len(common)}",
        flush=True,
    )
    if len(common) == 0:
        print("annotation image_ids:", sorted(by_image)[:5], "parquet:", sorted(raw_imgs)[:5])
        raise SystemExit("no image_id overlap between test.json and val.parquet")

    out: dict[str, dict[str, dict]] = {}
    n_ok = 0
    for iid in sorted(common):
        try:
            im = Image.open(io.BytesIO(raw_imgs[iid])).convert("RGB")
        except Exception as exc:  # noqa: BLE001
            print(f"image {iid}: decode failed: {exc}", flush=True)
            continue
        W, H = im.size
        per: dict[str, dict] = {}
        for a in by_image[iid]:
            bbox = a.get("bbox")
            if not bbox or len(bbox) < 4:
                continue
            x, y, w, h = [float(v) for v in bbox[:4]]
            x0, y0 = max(0, int(math.floor(x))), max(0, int(math.floor(y)))
            x1, y1 = min(W, int(math.ceil(x + w))), min(H, int(math.ceil(y + h)))
            if x1 - x0 < 2 or y1 - y0 < 2:
                continue
            crop = im.crop((x0, y0, x1, y1))
            mask = Image.new("L", crop.size, 0)
            seg = a.get("segmentation")
            drew = False
            if isinstance(seg, list):
                draw = ImageDraw.Draw(mask)
                for poly in seg:
                    if not isinstance(poly, list) or len(poly) < 6:
                        continue
                    pts = [
                        (float(poly[k]) - x0, float(poly[k + 1]) - y0)
                        for k in range(0, len(poly) - 1, 2)
                    ]
                    if len(pts) >= 3:
                        draw.polygon(pts, fill=255)
                        drew = True
            if not drew:
                draw = ImageDraw.Draw(mask)
                mx, my = crop.size[0] * 0.15, crop.size[1] * 0.15
                draw.rectangle([mx, my, crop.size[0] - mx, crop.size[1] - my], fill=255)
            arr = np.asarray(crop, dtype=np.float32)
            m = np.asarray(mask, dtype=bool)
            sel = arr[m] if m.any() else arr.reshape(-1, 3)
            if sel.size == 0:
                continue
            med = np.median(sel, axis=0)
            rgb = (float(med[0]), float(med[1]), float(med[2]))
            color, dist = nearest_color(rgb)
            per[str(a["id"])] = {
                "color": color,
                "rgb": [int(round(v)) for v in rgb],
                "labDist": dist,
                "px": int(sel.shape[0]),
            }
            n_ok += 1
        if per:
            out[str(iid)] = per

    meta = {
        "source": "fashionpedia test annotations + HF sandrocaseiro/fashionpedia val images",
        "method": "median RGB inside segmentation mask -> nearest StyleMe PALETTE anchor in Lab/D65",
        "images": len(out),
        "annotations": n_ok,
        "paletteAnchorsRgb": {k: [round(v, 1) for v in hsl_to_rgb(*hsl)] for k, hsl in PALETTE.items()},
    }
    json.dump({"meta": meta, "colors": out}, open(OUT, "w"), separators=(",", ":"), sort_keys=True)
    print(f"wrote {OUT}: {len(out)} images, {n_ok} garment colours", flush=True)


if __name__ == "__main__":
    main()
