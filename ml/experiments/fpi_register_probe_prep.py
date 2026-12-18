#!/usr/bin/env python3
"""
T-113 Phase B (arm b, Q-013): FPI/fashionpedia label probe — LOCAL prep step.

Derives outfit-level style-register labels from the GT-labeled
fashionpedia-train flywheel crops (Yves, T-104: 40,321 crops / ~10k outfits,
`ml/data/flywheel/fashionpedia-train/manifest.jsonl`), selects the capped
probe set, and packs a self-contained tar for the remote probe
(`fpi_register_probe.py` on Colab).

Label design (the "Fashionpedia nickname+opening+finishing clusters" arm of
D1, docs/PERCEPTION_DIMENSIONS.md row D1): register is an OUTFIT-level read,
so each image (one worn look) gets one label from a deterministic rule table
over its garment GT category names (the supervised "nickname" axis) plus the
tagger's material/formality/color fields (opening/finishing stand-ins — the
train tagger fields are coarse: pattern is 100% solid, formality only 1/3,
so they contribute only where they vary). First match wins; unmatched outfits
form the unlabeled negative pool.

Rule table (priority order, documented in the eval JSON). Fashionpedia is a
street-style corpus: evening/boho/athleisure are structurally rare, so rules
aim at defensible coverage, not maximal purity (the probe measures whether
the EMBEDDING separates the label-defined groups — noisy labels bias the
gate toward NO-GO, which is the honest direction):
  1. evening    — dress/jumpsuit + a formality-3 crop (dressy read)
  2. workwear   — tie, or shirt+bottom+tailoring (jacket/vest/coat/belt)
  3. athleisure — tights/stockings + t-shirt/top without outerwear
  4. heritage   — >=1 heavy-material garment + structured layering
                  (coat/jacket/sweater/cardigan) + shirt/tie/belt
  5. street     — t-shirt/top + outerwear, no formality-3 crop
  6. boho       — dress/skirt + hat (free-spirited layering)
  7. minimal    — <=3 garments, all-neutral palette, no hat/scarf/outerwear

Run locally (lightweight JSON + file I/O, no model compute):

    python3 ml/experiments/fpi_register_probe_prep.py \
        --out /tmp/opencode/t113_fpi_register.tar
"""
from __future__ import annotations

import argparse
import json
import random
import shutil
import tarfile
import tempfile
from collections import Counter
from pathlib import Path

SEED = 20261219
MAX_PER_CLASS = 400
MAX_NEGATIVES = 1500
MANIFEST = Path("ml/data/flywheel/fashionpedia-train/manifest.jsonl")

# GT category names (exact strings in the T-104 train manifest)
DRESS = ("dress", "jumpsuit")
SKIRT = ("skirt",)
SHIRT = ("shirt, blouse",)
TSHIRT = ("top, t-shirt, sweatshirt",)
BOTTOM = ("pants", "shorts", "skirt")
TIGHTS = ("tights, stockings",)
OUTER = ("jacket", "coat", "vest", "cape")
TAILOR = ("jacket", "vest", "coat", "belt")
LAYERED = ("coat", "jacket", "sweater", "cardigan")
ACC = (
    "bag, wallet", "belt", "glasses", "sock", "hat", "watch", "glove",
    "scarf", "tie", "headband, head covering, hair accessory",
    "leg warmer", "umbrella",
)
NEUTRAL = {"black", "grey", "brown", "tan", "navy", "cream", "white"}


def label_outfit(garments: set[str], form3: bool, heavy: int, colors: set[str], n: int) -> str | None:
    has = lambda names: bool(set(names) & garments)
    if has(DRESS) and form3:
        return "evening"
    if "tie" in garments or (has(SHIRT) and has(BOTTOM) and has(TAILOR)):
        return "workwear"
    if has(TIGHTS) and has(TSHIRT) and not has(OUTER):
        return "athleisure"
    if heavy >= 1 and has(LAYERED) and (has(SHIRT) or "tie" in garments or "belt" in garments):
        return "heritage"
    if has(TSHIRT) and has(OUTER) and not form3:
        return "street"
    if (has(DRESS) or has(SKIRT)) and "hat" in garments:
        return "boho"
    if (
        n <= 3
        and colors
        and colors <= NEUTRAL
        and not (set(ACC) - {"bag, wallet"}) & garments
        and not has(OUTER)
    ):
        return "minimal"
    return None


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="/tmp/opencode/t113_fpi_register.tar")
    args = ap.parse_args()

    outfits: dict[str, list[dict]] = {}
    with open(MANIFEST) as f:
        for line in f:
            r = json.loads(line)
            outfits.setdefault(r["image_id"], []).append(r)

    labeled: dict[str, tuple[str | None, list[str], list[str]]] = {}
    dist_all: Counter[str] = Counter()
    for img, crops in outfits.items():
        names = {c["gt_category"] for c in crops}
        form3 = any(c["formality"] == 3 for c in crops)
        heavy = sum(1 for c in crops if c["material"] == "heavy")
        colors = set()
        for c in crops:
            colors.update(c["colors"] or [])
        reg = label_outfit(names, form3, heavy, colors, len(crops))
        slots = sorted({c["gt_slot"] for c in crops if c.get("gt_slot")})
        crops_rel = [f"{img}_{c['bbox_id']}.jpg" for c in crops]
        labeled[img] = (reg, crops_rel, slots)
        dist_all[reg or "__unlabeled__"] += 1

    print(f"outfits: {len(outfits)}")
    print("full distribution:", dict(dist_all.most_common()))

    rng = random.Random(SEED)
    by_class: dict[str, list[str]] = {}
    for img, (reg, _, _) in labeled.items():
        by_class.setdefault(reg or "__none__", []).append(img)
    for k in by_class:
        rng.shuffle(by_class[k])

    selected: list[dict] = []
    for cls, imgs in sorted(by_class.items()):
        cap = MAX_NEGATIVES if cls == "__none__" else MAX_PER_CLASS
        for img in imgs[:cap]:
            reg, crops_rel, slots = labeled[img]
            selected.append(
                {"image_id": img, "register": reg, "crops": crops_rel, "slots": slots}
            )

    sel_dist = Counter(o["register"] for o in selected)
    n_crops = sum(len(o["crops"]) for o in selected)
    print(f"selected: {len(selected)} outfits / {n_crops} crops")
    print("selected distribution:", dict(sel_dist.most_common()))

    src = MANIFEST.parent / "crops"
    missing = [c for o in selected for c in o["crops"] if not (src / c).exists()]
    if missing:
        raise SystemExit(f"MISSING CROPS: {len(missing)} (e.g. {missing[:3]})")

    with tempfile.TemporaryDirectory(dir="/tmp/opencode") as td:
        tdp = Path(td)
        (tdp / "labels.jsonl").write_text(
            "\n".join(json.dumps(o) for o in selected) + "\n"
        )
        (tdp / "crops").mkdir()
        for o in selected:
            for c in o["crops"]:
                shutil.copy2(src / c, tdp / "crops" / c)
        with tarfile.open(args.out, "w") as t:
            t.add(tdp / "labels.jsonl", arcname="labels.jsonl")
            t.add(tdp / "crops", arcname="crops")
    print(f"tar: {args.out} ({Path(args.out).stat().st_size / 1e6:.1f} MB)")


if __name__ == "__main__":
    main()
