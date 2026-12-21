#!/usr/bin/env python3
"""T-156/T-176 repair — regenerate missing phase-1 fashionpedia crops + gt_slot.

Finding (2026-12-21, Yves): combined/manifest_all.jsonl has 5,932 phase-1
fashionpedia rows whose crop files are not on disk (phase-1 crops lived on the
ephemeral VM / were lost in tars), and those rows lack `gt_slot` (their
gt_category is the raw int id as a string) and `mask_clean`.

This script (pure PIL, no ML):
  1. Re-crops every missing phase-1 crop from raw/fashionpedia/val.parquet with
     the exact T-096 geometry (15% pad, GT polygon mask, white composite, 256px
     PNG) into ml/data/flywheel/fashionpedia/crops/<image_id>_<bbox_id>.png.
  2. Backfills `gt_slot` on phase-1 rows in combined/manifest_all.jsonl +
     audit_all.jsonl (GT int-id map) and sets `mask_clean: true` (phase-1 GT
     masks that made it into the pack are the non-fragmented ones; the T-140
     gate did not exist at phase-1 time).

Usage: python3 ml/scripts/flywheel_repair_phase1.py [--root ml/data/flywheel]
"""
from __future__ import annotations

import argparse
import io
import json
from pathlib import Path

from PIL import Image, ImageDraw

SIZE = 256
GT_SLOT_MAP_INT = {
    0: "top", 1: "top", 2: "top", 3: "top",
    4: "outerwear", 5: "outerwear", 9: "outerwear", 12: "outerwear",
    6: "bottom", 7: "bottom", 8: "bottom", 21: "bottom",
    10: "dress", 11: "dress", 23: "shoes",
    13: "accessory", 14: "accessory", 15: "accessory", 16: "accessory",
    17: "accessory", 18: "accessory", 19: "accessory", 20: "accessory",
    22: "accessory", 24: "accessory", 25: "accessory", 26: "accessory",
    27: "accessory", 28: "accessory",
}


def mask_from_polygons(segs, w, h):
    mask = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(mask)
    for poly in segs or []:
        if not poly:
            continue
        pts = [(float(poly[i]), float(poly[i + 1])) for i in range(0, len(poly) - 1, 2)]
        if len(pts) >= 3:
            d.polygon(pts, fill=255)
    return mask


def crop_garment(img: Image.Image, bbox, segs):
    x, y, bw, bh = (float(v) for v in bbox[:4])
    pad_x, pad_y = bw * 0.15, bh * 0.15
    x0, y0 = max(0, int(x - pad_x)), max(0, int(y - pad_y))
    x1, y1 = min(img.width, int(x + bw + pad_x)), min(img.height, int(y + bh + pad_y))
    if x1 <= x0 or y1 <= y0:
        return None
    region = img.crop((x0, y0, x1, y1))
    full = mask_from_polygons(segs, img.width, img.height).crop((x0, y0, x1, y1))
    comp = Image.new("RGBA", region.size, (255, 255, 255, 255))
    comp.paste(region, (0, 0), full)
    return comp.convert("RGB").resize((SIZE, SIZE), Image.BICUBIC)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", default="ml/data/flywheel")
    parser.add_argument("--val", default="ml/raw/fashionpedia/val.parquet")
    args = parser.parse_args()
    root = Path(args.root)
    out_crops = root / "fashionpedia" / "crops"
    out_crops.mkdir(parents=True, exist_ok=True)
    combined = root / "combined"

    # Phase-1 refs to regenerate.
    man = [json.loads(l) for l in (combined / "manifest_all.jsonl").open()]
    needed: dict[str, tuple[str, str]] = {}  # crop -> (image_id, bbox_id)
    for r in man:
        if r.get("source") == "fashionpedia":
            needed.setdefault(r["crop"], (str(r["image_id"]), str(r["bbox_id"])))
    missing = {k: v for k, v in needed.items() if not (root / "fashionpedia" / k).exists()}
    print(f"phase-1 refs={len(needed)} missing={len(missing)}")
    if missing:
        import pyarrow.parquet as pq

        rows = pq.read_table(args.val).to_pylist()
        by_img: dict[str, list[tuple[str, object]]] = {}
        for r in rows:
            by_img.setdefault(str(r["image_id"]), []).append(r)
        done = 0
        for crop_ref, (img_id, bbox_id) in missing.items():
            for row in by_img.get(img_id, []):
                objs = row["objects"]
                ids = [str(x) for x in objs["bbox_id"]]
                if bbox_id not in ids:
                    continue
                j = ids.index(bbox_id)
                img = Image.open(io.BytesIO(row["image"]["bytes"])).convert("RGB")
                segs_all = objs.get("segmentation") or []
                segs = segs_all[j] if j < len(segs_all) else []
                c = crop_garment(img, objs["bbox"][j], segs)
                if c is not None:
                    c.save(root / "fashionpedia" / crop_ref, format="PNG")
                    done += 1
                break
        print(f"regenerated {done} crops")

    # Backfill gt_slot (+ mask_clean) on phase-1 rows in combined JSONLs.
    def patch(path: Path) -> int:
        rows = [json.loads(l) for l in path.open()]
        n = 0
        for r in rows:
            if r.get("source") == "fashionpedia" and not r.get("gt_slot"):
                try:
                    slot = GT_SLOT_MAP_INT.get(int(r.get("gt_category")))
                except (TypeError, ValueError):
                    slot = None
                if slot:
                    r["gt_slot"] = slot
                r.setdefault("mask_clean", True)
                n += 1
        with path.open("w") as fh:
            for r in rows:
                fh.write(json.dumps(r) + "\n")
        return n

    print("patched manifest rows:", patch(combined / "manifest_all.jsonl"))
    print("patched audit rows:", patch(combined / "audit_all.jsonl"))
    still = sum(1 for r in needed if not (root / "fashionpedia" / r).exists())
    print("phase-1 refs still missing after repair:", still)


if __name__ == "__main__":
    main()
