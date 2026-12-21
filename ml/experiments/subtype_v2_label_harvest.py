#!/usr/bin/env python3
"""T-162 — subtype v2 label harvest: count labeled crops per candidate class.

Sources (flywheel manifests, read-only):
  - fashionpedia-train / fashionpedia (phase-1): `gt_category` = 33 fine cats
  - fpi: `gt_category` = "masterCat/subCat/.." paths + existing subtype field
  - polyvore: no fine GT -> text-keyword mine via owj_items (T-094 corpus)

Output: class floor table (>=500 crops = trainable, >=100 = eval-only),
written to ml/artifacts/subtype_v2_harvest.json + printed summary.
Deterministic; light local compute (JSON counting only, no images).

Run: STYLEME_ROOT=<repo with ml/data> python3 ml/experiments/subtype_v2_label_harvest.py
"""
import collections
import json
import os
import sys

ROOT = os.environ.get("STYLEME_ROOT") or os.path.dirname(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
)
FLY = os.path.join(ROOT, "ml", "data", "flywheel")
OWJ = os.path.join(ROOT, "ml", "raw", "polyvore", "owj_items.parquet")

MIN_TRAIN = 500
MIN_EVAL = 100


def count_manifest(path: str, key: str) -> collections.Counter:
    c: collections.Counter = collections.Counter()
    try:
        with open(path) as f:
            for line in f:
                try:
                    m = json.loads(line)
                except json.JSONDecodeError:
                    continue
                cat = m.get(key)
                if isinstance(cat, str) and cat.strip():
                    c[cat.strip()] += 1
    except FileNotFoundError:
        pass
    return c


def main() -> None:
    fp = count_manifest(os.path.join(FLY, "fashionpedia-train", "manifest.jsonl"), "gt_category")
    fp += count_manifest(os.path.join(FLY, "fashionpedia", "manifest.jsonl"), "gt_category")
    fpi = count_manifest(os.path.join(FLY, "fpi", "manifest.jsonl"), "gt_category")
    fpi_sub = count_manifest(os.path.join(FLY, "fpi", "manifest.jsonl"), "subtype")
    poly_cat = count_manifest(os.path.join(FLY, "polyvore", "manifest.jsonl"), "gt_category")

    print("== Fashionpedia fine categories (flywheel crops) ==")
    for k, v in fp.most_common():
        print(f"  {k:<28}{v:>7}")
    print(f"  total: {sum(fp.values())}")

    print("\n== FPI subcategory paths (flywheel crops) ==")
    for k, v in fpi.most_common(15):
        print(f"  {k:<48}{v:>7}")
    print(f"  total: {sum(fpi.values())}")

    print("\n== FPI manifest `subtype` field ==")
    for k, v in fpi_sub.most_common(15):
        print(f"  {k:<28}{v:>7}")

    print("\n== Polyvore coarse categories (text-mine needed for fine) ==")
    for k, v in poly_cat.most_common():
        print(f"  {k:<20}{v:>7}")

    # Polyvore fine-class keyword counts from the owj text corpus.
    poly_kw: collections.Counter = collections.Counter()
    try:
        import pandas as pd

        df = pd.read_parquet(OWJ)
        text = (
            df["url_name"].fillna("") + " " + df["title"].fillna("") + " " + df["description"].fillna("")
        ).str.lower()
        KEYWORDS = {
            "hoodie": "hoodie", "cardigan": "cardigan", "blazer": "blazer",
            "trench": "trench", "parka": "parka", "puffer": "puffer",
            "jumpsuit": "jumpsuit", "bodysuit": "bodysuit", "joggers": "jogger",
            "chinos": "chino", "cargo": "cargo", "wide-leg": "wide leg",
            "bootcut": "bootcut", "skinny jeans": "skinny jeans",
            "wrap dress": "wrap dress", "slip dress": "slip dress",
            "sundress": "sundress", "maxi dress": "maxi dress",
            "midi dress": "midi dress", "mini dress": "mini dress",
            "kaftan": "kaftan", "kimono": "kimono", "turtleneck": "turtleneck",
            "v-neck": "v-neck", "crewneck": "crewneck", "polo": "polo",
            "tank top": "tank top", "crop top": "crop top", "camisole": "camisole",
            "bomber": "bomber", "denim jacket": "denim jacket",
            "flannel": "flannel", "chambray": "chambray", "overalls": "overalls",
            "leggings": "leggings", "kilt": "kilt", "sarong": "sarong",
            "espadrilles": "espadrille", "loafers": "loafer", "sneakers": "sneaker",
            "oxford": "oxford", "derby": "derby", "chelsea": "chelsea",
            "ballet flats": "ballet flat", "mules": "mule", "slides": "slide",
            "slingback": "slingback", "stilettos": "stiletto", "wedges": "wedge",
            "ankle boots": "ankle boot", "knee boots": "knee boot",
            "sweatpants": "sweatpants", "track pants": "track pants",
            "pleated skirt": "pleated skirt", "pencil skirt": "pencil skirt",
            "denim shorts": "denim shorts", "bermuda": "bermuda",
        }
        import re

        for cls, kw in KEYWORDS.items():
            pat = re.escape(kw)
            poly_kw[cls] = int(text.str.contains(pat).sum())
        print("\n== Polyvore text keyword item counts (251k corpus) ==")
        for k, v in poly_kw.most_common(20):
            print(f"  {k:<20}{v:>7}")
    except Exception as e:  # noqa: BLE001
        print(f"\n(owj parquet unavailable: {e})")

    out = {
        "task": "T-162",
        "fashionpedia_counts": dict(fp),
        "fpi_paths": dict(fpi),
        "fpi_subtype": dict(fpi_sub),
        "polyvore_coarse": dict(poly_cat),
        "polyvore_keyword_items": dict(poly_kw),
        "floors": {"min_train": MIN_TRAIN, "min_eval": MIN_EVAL},
    }
    os.makedirs("ml/artifacts", exist_ok=True)
    with open("ml/artifacts/subtype_v2_harvest.json", "w") as f:
        json.dump(out, f, indent=1, sort_keys=True)
    print("\nwrote ml/artifacts/subtype_v2_harvest.json")


if __name__ == "__main__":
    main()
