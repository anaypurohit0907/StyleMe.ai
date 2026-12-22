#!/usr/bin/env python3
"""T-096 — segmentation data flywheel, phase 1: Fashionpedia street crops.

Anay's order (2026-12-17): "try segmentation models so we can get way more
data for tuning." The on-device cutout stays u2netp (T-088's lane); this
pipeline is OFFLINE-ONLY heavy labeling for the tuning corpora:

  1. Fashionpedia val (HF `detection-datasets/fashionpedia`): street photos
     with per-garment GT bboxes + polygon masks + fine-grained categories.
  2. Crop each garment (GT bbox + GT mask, padded, composited on white) —
     the same white-composite convention the shipped tagger was trained on.
  3. Label through the EXACT shipped pipeline (MobileCLIP embed + probes +
     slot/subtype heads + dominant color) — so flywheel labels share the
     app's vocabulary, not Fashionpedia's 294 classes.
  4. Confidence gate + disagreement audit: head != probe slot, low head
     confidence, or GT category mapped to a different slot -> audit queue
     for agent sampling (never auto-trusted).

Outputs (idempotent, resume-safe — `.done` markers per image):
  flywheel/fashionpedia/crops/<image_id>_<bbox_id>.png   white-composite cutouts
  flywheel/fashionpedia/manifest.jsonl                   per-crop labels + confidences
  flywheel/fashionpedia/pairs.jsonl                      co-worn garment pairs per image
  flywheel/fashionpedia/summary.md                       run stats
  flywheel/fashionpedia/audit.jsonl                      disagreement queue

The pairs feed the pair-priors / pair-coherence lanes (T-092/T-094/T-095);
the labeled crops feed head retraining (T-080) and real-crop oracle packs
(batch-03+). License: Fashionpedia is non-commercial — eval/research use
only, same as every corpus in ml/raw (re-review before commercial use).

Phase 2 (later commits, same script): polyvore items (SAM masks — no GT
masks on the item images) and FPI flat-lays. --sam wires SAM ViT-B for
those sources; phase 1 uses the GT masks so SAM is optional.

Usage (Colab, STYLEME_ROOT set):
    python ml/experiments/segment_flywheel.py --source fashionpedia
    python ml/experiments/segment_flywheel.py --source fashionpedia --limit 50
"""
from __future__ import annotations

import argparse
import base64
import io
import json
import os
import sys
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(os.environ.get("STYLEME_ROOT", "/content/drive/MyDrive/StyleMe"))
ART = ROOT / "artifacts"
SIZE = 256
MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)
SLOT_CONF_MIN = 0.5

# Fashionpedia category -> our 6-slot taxonomy. GT is the audit side only:
# a disagreement between GT slot and tagger slot is a queue flag, never a
# silent override. Two shapes exist: raw parquet rows carry int ids from
# test.json (0-28 garments; 29-45 are part annotations — sleeve, pocket,
# neckline — skipped), HF `detection-datasets/fashionpedia` carries class
# names (same map as notebook 04). Unknown names are parts -> skip.
GT_SLOT_MAP_INT: dict[int, str] = {
    0: "top", 1: "top", 2: "top", 3: "top",           # shirt/top/sweater/cardigan
    4: "outerwear", 5: "outerwear", 9: "outerwear", 12: "outerwear",  # jacket/vest/coat/cape
    6: "bottom", 7: "bottom", 8: "bottom", 21: "bottom",  # pants/shorts/skirt/tights
    10: "dress", 11: "dress",                          # dress/jumpsuit
    23: "shoes",
    13: "accessory", 14: "accessory", 15: "accessory", 16: "accessory",
    17: "accessory", 18: "accessory", 19: "accessory", 20: "accessory",
    22: "accessory", 24: "accessory", 25: "accessory", 26: "accessory",
    27: "accessory", 28: "accessory",
}
GT_SLOT_MAP_NAME: dict[str, str] = {
    "shirt, blouse": "top", "top, t-shirt, sweatshirt": "top", "sweater": "top",
    "cardigan": "top",
    "jacket": "outerwear", "vest": "outerwear", "coat": "outerwear", "cape": "outerwear",
    "pants": "bottom", "shorts": "bottom", "skirt": "bottom",
    "dress, jumpsuit": "dress", "dress": "dress", "jumpsuit": "dress",
    "shoe": "shoes",
    "bag, wallet": "accessory", "belt": "accessory", "glasses": "accessory",
    "hat": "accessory", "headband, head covering, hair accessory": "accessory",
    "tie": "accessory", "glove": "accessory", "watch": "accessory",
    "scarf": "accessory", "umbrella": "accessory",
    "tights, stockings": "bottom", "sock": "accessory", "leg warmer": "accessory",
}


def resolve_gt(cat: object) -> tuple[str | None, bool]:
    """(gt_slot, is_garment). Parts/unknown -> (None, False) = skip the crop."""
    if not isinstance(cat, str):
        try:
            cat_int = int(cat)  # numpy int / int
        except Exception:  # noqa: BLE001
            return None, False
        if cat_int in GT_SLOT_MAP_INT:
            return GT_SLOT_MAP_INT[cat_int], True
        return None, False  # 29-45 = part annotations
    name = str(cat)
    if name in GT_SLOT_MAP_NAME:
        return GT_SLOT_MAP_NAME[name], True
    return None, False  # unknown / part name


def log(msg: str) -> None:
    print(msg, flush=True)


# ---------------------------------------------------------------------------
# Shipped tagger pipeline (self-contained mirror of ml/serve_tagger.py — the
# flywheel runs on Colab without the server deps).
# ---------------------------------------------------------------------------

class Tagger:
    def __init__(self) -> None:
        import onnxruntime as ort

        self.ort = ort
        providers = (
            ["CUDAExecutionProvider", "CPUExecutionProvider"]
            if "CUDAExecutionProvider" in ort.get_available_providers()
            else ["CPUExecutionProvider"]
        )
        self.providers = providers
        self.sess = ort.InferenceSession(str(ART / "mobileclip_s1_image.onnx"), providers=providers)
        self.input_name = self.sess.get_inputs()[0].name
        self.prompt_emb = np.load(ART / "prompt_embeddings.npy").astype(np.float32)
        self.taxonomy = json.loads((ART / "taxonomy.json").read_text())
        self.probes = json.loads((ART / "probes.json").read_text())
        # T-203/T-205 parity: label with the SHIPPED head — slot_worn_aug
        # (worn 88.2% / FPI 97.9%) supersedes slot_background_aug; keep
        # background_aug then the product baseline as fallbacks for older
        # bundles (the product baseline is not what the app predicts).
        slot_name = next(
            (
                name
                for name in ("slot_worn_aug", "slot_background_aug", "slot_product_mobilenet")
                if (ART / f"{name}.onnx").exists()
            ),
            "slot_product_mobilenet",
        )
        self.slot_model_name = slot_name
        self.slot_session = ort.InferenceSession(str(ART / f"{slot_name}.onnx"), providers=providers)
        self.subtype_session = ort.InferenceSession(str(ART / "subtype_mobilenet.onnx"), providers=providers)
        self.slot_meta = json.loads((ART / f"{slot_name}.json").read_text())
        self.subtype_meta = json.loads((ART / "subtype_mobilenet.json").read_text())
        import yaml

        self.palette = {
            name: np.array(rgb, dtype=np.float32)
            for name, rgb in yaml.safe_load((ROOT / "taxonomy.yaml").read_text())["palette"].items()
        }
        groups: dict[str, dict[str, np.ndarray]] = {}
        for row, key in enumerate(self.taxonomy["prompts"]):
            group, _, value = key.partition(":")
            groups.setdefault(group, {})[value] = self.prompt_emb[row]
        self.groups = groups

    def embed(self, im: Image.Image) -> np.ndarray:
        # T-161: MobileCLIP-S1 takes RAW 0..1 (open_clip preprocess has no
        # mean/std normalization). MEAN/STD stays only for the MobileNet
        # slot/subtype heads (classify_slot/classify_subtype).
        small = im.resize((SIZE, SIZE), Image.BILINEAR)
        arr = np.asarray(small, dtype=np.float32) / 255.0
        tensor = np.transpose(arr, (2, 0, 1))[None].astype(np.float32)
        out = self.sess.run(None, {self.input_name: tensor})[0]
        v = np.asarray(out, dtype=np.float32).ravel()
        n = float(np.linalg.norm(v))
        return v / (n if n else 1.0)

    def zero_shot(self, embedding: np.ndarray, group: str) -> str | None:
        table = self.groups.get(group, {})
        if not table:
            return None
        return max(table.items(), key=lambda kv: float(np.dot(embedding, kv[1])))[0]

    def probe(self, embedding: np.ndarray, group: str) -> str | None:
        p = self.probes.get(group)
        if not p:
            return None
        w = np.asarray(p["W"], dtype=np.float32)
        b = np.asarray(p["b"], dtype=np.float32)
        return str(p["labels"][int(np.argmax(w @ embedding + b))])

    def classify_slot(self, im: Image.Image) -> tuple[str, float]:
        small = im.resize((224, 224), Image.BICUBIC)
        arr = np.asarray(small, dtype=np.float32) / 255.0
        arr = np.transpose((arr - MEAN) / STD, (2, 0, 1))[None].astype(np.float32)
        logits = np.asarray(self.slot_session.run(None, {self.slot_session.get_inputs()[0].name: arr})[0]).ravel()
        probs = np.exp(logits - logits.max())
        probs /= probs.sum()
        idx = int(probs.argmax())
        return str(self.slot_meta["labels"][idx]), float(probs[idx])

    def classify_subtype(self, im: Image.Image, slot: str) -> str | None:
        small = im.resize((224, 224), Image.BICUBIC)
        arr = np.asarray(small, dtype=np.float32) / 255.0
        arr = np.transpose((arr - MEAN) / STD, (2, 0, 1))[None].astype(np.float32)
        logits = np.asarray(self.subtype_session.run(None, {self.subtype_session.get_inputs()[0].name: arr})[0]).ravel()
        probs = np.exp(logits - logits.max())
        probs /= probs.sum()
        idx = int(probs.argmax())
        label = self.subtype_meta["labels"][idx]
        if probs[idx] < 0.6 or self.subtype_meta["slot_by_label"].get(label) != slot:
            return None
        return str(label)

    def dominant_color(self, im: Image.Image) -> str:
        arr = np.asarray(im.resize((64, 64)), dtype=np.float32)
        h, w = arr.shape[:2]
        crop = arr[int(h * 0.2):int(h * 0.8), int(w * 0.2):int(w * 0.8)]
        med = np.median(crop.reshape(-1, 3), axis=0)
        return min(self.palette, key=lambda n: float(np.linalg.norm(med - self.palette[n])))


CASUAL_SUBTYPES = {"t-shirt", "tank top", "shorts", "joggers", "sneakers", "running shoes", "sandals"}
FORMAL_SUBTYPES = {"button-down shirt", "trousers", "dress shoes", "skirt", "dress"}


def label_crop(tagger: Tagger, im: Image.Image) -> dict:
    """Full shipped-pipeline label + confidences for one cutout crop."""
    e = tagger.embed(im)
    slot, slot_conf = tagger.classify_slot(im)
    slot_probe = tagger.probe(e, "slot")
    slot_zs = tagger.zero_shot(e, "slot")
    subtype = tagger.classify_subtype(im, slot)
    formality_raw = tagger.probe(e, "formality") or tagger.zero_shot(e, "formality") or "3"
    try:
        formality = max(1, min(5, int(formality_raw)))
    except ValueError:
        formality = 3
    if subtype in CASUAL_SUBTYPES:
        formality = min(formality, 2)
    if subtype in FORMAL_SUBTYPES:
        formality = max(formality, 3)
    return {
        "slot": slot,
        "slot_conf": round(slot_conf, 3),
        "slot_probe": slot_probe,
        "slot_zero_shot": slot_zs,
        "colors": [tagger.dominant_color(im)],
        "subtype": subtype,
        "formality": formality,
        "pattern": tagger.zero_shot(e, "patterns") or "solid",
        "fit": tagger.zero_shot(e, "fits") or "regular",
        "season": tagger.zero_shot(e, "seasons") or "all",
        "material": tagger.zero_shot(e, "materials") or "medium",
    }


def audit_reason(label: dict, gt_category: object, gt_slot: str | None = None) -> str | None:
    """Confidence gate + disagreement audit (guardrail: never auto-trust).

    T-104: when a GT slot exists it is the authoritative disagreement signal
    (head != GT is the queue). The slot PROBE is noisy on flat-lay crops
    (FPI smoke: probe==GT 28%, head==GT 92% — probe predicted dress/accessory
    for everything), so probe-vs-head alone only flags when there is no GT
    (worn/no-GT crops, where it caught the scarf->dress mislabels).
    """
    reasons: list[str] = []
    if label["slot_conf"] < SLOT_CONF_MIN:
        reasons.append(f"slot conf {label['slot_conf']} < {SLOT_CONF_MIN}")
    if gt_slot is None:
        gt_slot, _ = resolve_gt(gt_category)
    if gt_slot:
        if gt_slot != label["slot"]:
            reasons.append(f"GT '{gt_category}' -> {gt_slot} != head {label['slot']}")
    elif label["slot_probe"] and label["slot_probe"] != label["slot"]:
        reasons.append(f"probe slot {label['slot_probe']} != head {label['slot']}")
    return "; ".join(reasons) if reasons else None


def mask_from_polygons(segs: list, w: int, h: int) -> np.ndarray:
    """COCO-style polygon list -> boolean mask (GT segmentation is the cutout)."""
    mask = np.zeros((h, w), dtype=bool)
    for poly in segs:
        if not poly:
            continue
        pts = [(float(poly[i]), float(poly[i + 1])) for i in range(0, len(poly) - 1, 2)]
        if len(pts) < 3:
            continue
        im = Image.new("L", (w, h), 0)
        ImageDraw.Draw(im).polygon(pts, fill=255)
        mask |= np.asarray(im) > 0
    return mask


# ---------------------------------------------------------------------------
# T-140 crop-quality gate — fragmented masks make garbage crops (audit #2)
# ---------------------------------------------------------------------------
MASK_MAX_COMPONENTS = 4
MASK_MIN_LARGEST_FRAC = 0.6


def mask_cleanliness(mask: np.ndarray) -> dict:
    """Connectivity stats for a boolean garment mask (4-connected).

    A clean garment mask is one (or a few) connected blobs; a fragmented GT
    polygon (occlusion / multi-part annotation) scatters into many small
    islands and composites a garbage crop. The mask is strided down to
    <=128px first so the flood fill costs ~nothing per garment.
    """
    if not mask.any():
        return {"components": 0, "largest_frac": 0.0, "area": 0}
    h, w = mask.shape
    step = max(1, max(h, w) // 128)
    small = mask[::step, ::step]
    hh, ww = small.shape
    seen = np.zeros((hh, ww), dtype=bool)
    areas: list[int] = []
    for sy in range(hh):
        for sx in range(ww):
            if not small[sy, sx] or seen[sy, sx]:
                continue
            stack = [(sy, sx)]
            seen[sy, sx] = True
            area = 0
            while stack:
                cy, cx = stack.pop()
                area += 1
                if cy > 0 and small[cy - 1, cx] and not seen[cy - 1, cx]:
                    seen[cy - 1, cx] = True
                    stack.append((cy - 1, cx))
                if cy + 1 < hh and small[cy + 1, cx] and not seen[cy + 1, cx]:
                    seen[cy + 1, cx] = True
                    stack.append((cy + 1, cx))
                if cx > 0 and small[cy, cx - 1] and not seen[cy, cx - 1]:
                    seen[cy, cx - 1] = True
                    stack.append((cy, cx - 1))
                if cx + 1 < ww and small[cy, cx + 1] and not seen[cy, cx + 1]:
                    seen[cy, cx + 1] = True
                    stack.append((cy, cx + 1))
            areas.append(area)
    total = sum(areas)
    return {
        "components": len(areas),
        "largest_frac": (max(areas) / total) if total else 0.0,
        "area": int(mask.sum()),
    }


def mask_fragmented(mask: np.ndarray) -> bool:
    """Gate: many components or a minority largest blob = fragmented mask."""
    stats = mask_cleanliness(mask)
    return (
        stats["components"] > MASK_MAX_COMPONENTS
        or stats["largest_frac"] < MASK_MIN_LARGEST_FRAC
    )


def crop_garment(img: Image.Image, bbox: list, segs: list) -> tuple[Image.Image, bool, bool] | None:
    """GT bbox + GT mask -> padded white-composite crop (256px).

    Returns (crop, masked, clean). When the GT mask is empty (occluded/small
    objects), falls back to the raw bbox crop — the audit queue flags it
    instead of dropping the garment. `clean` is False when the mask is
    fragmented (T-140 crop-quality gate) — callers route those to audit.
    """
    x, y, bw, bh = (float(v) for v in bbox[:4])
    pad_x, pad_y = bw * 0.15, bh * 0.15
    x0, y0 = max(0, int(x - pad_x)), max(0, int(y - pad_y))
    x1, y1 = min(img.width, int(x + bw + pad_x)), min(img.height, int(y + bh + pad_y))
    if x1 <= x0 or y1 <= y0:
        return None
    region = img.crop((x0, y0, x1, y1))
    mask_full = mask_from_polygons(segs, img.width, img.height)
    mask = mask_full[y0:y1, x0:x1]
    if not mask.any():
        return region.convert("RGB").resize((SIZE, SIZE), Image.BICUBIC), False, True
    clean = not mask_fragmented(mask)
    alpha = Image.fromarray((mask * 255).astype(np.uint8), mode="L")
    comp = Image.new("RGBA", region.size, (255, 255, 255, 255))
    comp.paste(region, (0, 0), alpha)
    return comp.convert("RGB").resize((SIZE, SIZE), Image.BICUBIC), True, clean


# ---------------------------------------------------------------------------
# Fashionpedia source
# ---------------------------------------------------------------------------

def process_fashionpedia(tagger: Tagger, out: Path, limit: int, offset: int) -> None:
    out.mkdir(parents=True, exist_ok=True)
    crops_dir = out / "crops"
    crops_dir.mkdir(exist_ok=True)
    manifest_path = out / "manifest.jsonl"
    pairs_path = out / "pairs.jsonl"
    audit_path = out / "audit.jsonl"
    done_path = out / "done.txt"
    done = set(done_path.read_text().splitlines()) if done_path.exists() else set()

    import pyarrow.parquet as pq

    parquet = ROOT / "raw" / "fashionpedia" / "val.parquet"
    table = pq.read_table(str(parquet))
    # Resume-safe: load previously written rows so a chunked restart appends
    # instead of truncating earlier chunks' manifest/audit/pairs (Onyx review).
    m_rows: list[str] = manifest_path.read_text().splitlines() if manifest_path.exists() else []
    a_rows: list[str] = audit_path.read_text().splitlines() if audit_path.exists() else []
    p_rows: list[str] = pairs_path.read_text().splitlines() if pairs_path.exists() else []
    n_crops = n_audit = n_skipped = n_fragmented = 0
    t0 = time.time()

    batch = table.to_pylist()
    if limit:
        batch = batch[offset:offset + limit]
    elif offset:
        batch = batch[offset:]
    for i, row in enumerate(batch):
        image_id = str(row["image_id"])
        if image_id in done:
            continue
        img = Image.open(io.BytesIO(row["image"]["bytes"])).convert("RGB")
        objs = row["objects"]
        n_bbox = len(objs["bbox_id"])
        garments: list[dict] = []
        for j in range(n_bbox):
            gt_slot, is_garment = resolve_gt(objs["category"][j])
            if not is_garment:
                n_skipped += 1  # part annotation (sleeve, pocket…) or unknown
                continue
            try:
                cropped = crop_garment(img, objs["bbox"][j], objs["segmentation"][j])
            except Exception:  # noqa: BLE001 — one bad bbox must not sink the image
                n_skipped += 1
                continue
            if cropped is None:
                n_skipped += 1
                continue
            crop, masked, clean = cropped
            label = label_crop(tagger, crop)
            reason = audit_reason(label, objs["category"][j], gt_slot)
            if not masked:
                reason = (reason + "; " if reason else "") + "gt mask empty — raw bbox crop"
            # T-140 crop-quality gate: fragmented masks go to the audit queue,
            # never into auto-ingest.
            if not clean:
                n_fragmented += 1
                reason = (reason + "; " if reason else "") + "fragmented mask — crop quality gate"
            bbox_id = str(objs["bbox_id"][j])
            rel = f"crops/{image_id}_{bbox_id}.png"
            buf = io.BytesIO()
            crop.save(buf, format="PNG")
            crop_bytes = buf.getvalue()
            (crops_dir / f"{image_id}_{bbox_id}.png").write_bytes(crop_bytes)
            record = {
                "source": "fashionpedia",
                "image_id": image_id,
                "bbox_id": bbox_id,
                "gt_category": str(objs["category"][j]),
                **label,
                "audit": bool(reason),
                "audit_reason": reason,
                "mask_clean": clean,
                "crop": rel,
            }
            m_rows.append(json.dumps(record))
            if reason:
                a_rows.append(json.dumps(record))
                n_audit += 1
            garments.append(record)
            n_crops += 1
        if garments:
            p_rows.append(json.dumps({"image_id": image_id, "garments": garments}))
        done.add(image_id)
        if (i + 1) % 25 == 0:
            done_path.write_text("\n".join(sorted(done)) + "\n")
            log(f"[{i + 1}/{len(batch)}] {n_crops} crops, {n_audit} audit, {time.time() - t0:.0f}s")
            manifest_path.write_text("\n".join(m_rows) + "\n")
            audit_path.write_text("\n".join(a_rows) + "\n")
            pairs_path.write_text("\n".join(p_rows) + "\n")

    done_path.write_text("\n".join(sorted(done)) + "\n")
    manifest_path.write_text("\n".join(m_rows) + "\n")
    audit_path.write_text("\n".join(a_rows) + "\n")
    pairs_path.write_text("\n".join(p_rows) + "\n")
    total_crops = len(m_rows)
    total_audit = len(a_rows)
    summary = (
        f"# T-096 flywheel — fashionpedia\n\n"
        f"- images: {len(done)} (this chunk skipped {n_skipped} bad bboxes/masks)\n"
        f"- crops: {total_crops} (this chunk {n_crops})\n"
        f"- audit queue: {total_audit} ({100 * total_audit / max(1, total_crops):.1f}%)\n"
        f"- fragmented-mask flags (T-140 gate): {n_fragmented}\n"
        f"- runtime: {time.time() - t0:.0f}s\n"
        f"- license: non-commercial (eval/research only)\n"
    )
    (out / "summary.md").write_text(summary)
    log(summary)
    log(f"done — {n_crops} crops, {n_audit} audit; outputs in {out}")


# ---------------------------------------------------------------------------
# FPI source — Fashion Product Images flat-lays (T-104)
# ---------------------------------------------------------------------------

FPI_CAT_SLOT: dict[str, str] = {
    "shoes": "shoes",
    "jewellery": "accessory",
    "bags": "accessory",
    "tops": "top",
    "bottoms": "bottom",
    "all-body": "dress",
    "outerwear": "outerwear",
    "sunglasses": "accessory",
    "accessories": "accessory",
    "hats": "accessory",
    "scarves": "accessory",
}


def fpi_slot_of(row: dict) -> str | None:
    """Same mapping as ml/experiments/train_slot_product.py slot_of."""
    sub = str(row.get("subCategory", ""))
    at = str(row.get("articleType", ""))
    master = str(row.get("masterCategory", ""))
    if master == "Footwear":
        return "shoes"
    if master == "Accessories":
        return "accessory"
    if at in ("Dresses", "Sarees"):
        return "dress"
    if at in ("Jackets", "Rain Jacket"):
        return "outerwear"
    if sub == "Topwear":
        return "top"
    if sub == "Bottomwear":
        return "bottom"
    return None


def process_fpi(tagger: Tagger, out: Path, limit: int, offset: int) -> None:
    """Flat-lay images: full-image crop (single garment), GT slot from styles.csv."""
    import csv

    out.mkdir(parents=True, exist_ok=True)
    crops_dir = out / "crops"
    crops_dir.mkdir(exist_ok=True)
    manifest_path = out / "manifest.jsonl"
    audit_path = out / "audit.jsonl"
    done_path = out / "done.txt"
    done = set(done_path.read_text().splitlines()) if done_path.exists() else set()
    m_rows: list[str] = manifest_path.read_text().splitlines() if manifest_path.exists() else []
    a_rows: list[str] = audit_path.read_text().splitlines() if audit_path.exists() else []
    n_crops = n_audit = n_skipped = 0
    t0 = time.time()

    base = ROOT / "data" / "fashion-product"
    img_dir = base / "images"
    rows: list[dict] = []
    with (base / "styles.csv").open(newline="", encoding="utf-8", errors="ignore") as fh:
        for row in csv.DictReader(fh):
            slot = fpi_slot_of(row)
            if slot is None:
                continue
            if not (img_dir / f"{row['id']}.jpg").exists():
                continue
            row["_slot"] = slot
            rows.append(row)
    if offset:
        rows = rows[offset:]
    if limit:
        rows = rows[:limit]
    for i, row in enumerate(rows):
        image_id = str(row["id"])
        if image_id in done:
            continue
        try:
            img = Image.open(img_dir / f"{image_id}.jpg").convert("RGB")
        except Exception:  # noqa: BLE001 — corrupt file: skip
            n_skipped += 1
            continue
        crop = img.resize((SIZE, SIZE), Image.BICUBIC)
        label = label_crop(tagger, crop)
        reason = audit_reason(label, str(row.get("articleType", "")), row["_slot"])
        rel = f"crops/{image_id}.jpg"
        crop.save(crops_dir / f"{image_id}.jpg", format="JPEG", quality=90)
        record = {
            "source": "fpi",
            "image_id": image_id,
            "gt_category": f"{row.get('masterCategory','')}/{row.get('subCategory','')}/{row.get('articleType','')}",
            "gt_slot": row["_slot"],
            **label,
            "audit": bool(reason),
            "audit_reason": reason,
            "crop": rel,
        }
        m_rows.append(json.dumps(record))
        if reason:
            a_rows.append(json.dumps(record))
            n_audit += 1
        n_crops += 1
        done.add(image_id)
        if (i + 1) % 100 == 0:
            done_path.write_text("\n".join(sorted(done)) + "\n")
            manifest_path.write_text("\n".join(m_rows) + "\n")
            audit_path.write_text("\n".join(a_rows) + "\n")
            if (i + 1) % 1000 == 0:
                log(f"[{i + 1}/{len(rows)}] {n_crops} crops, {n_audit} audit, {time.time() - t0:.0f}s")
    done_path.write_text("\n".join(sorted(done)) + "\n")
    manifest_path.write_text("\n".join(m_rows) + "\n")
    audit_path.write_text("\n".join(a_rows) + "\n")
    total_crops = len(m_rows)
    total_audit = len(a_rows)
    summary = (
        f"# T-104 flywheel — fpi flat-lays\n\n"
        f"- images done: {len(done)} (skipped {n_skipped} unreadable)\n"
        f"- crops: {total_crops} (this chunk {n_crops})\n"
        f"- audit queue: {total_audit} ({100 * total_audit / max(1, total_crops):.1f}%)\n"
        f"- runtime: {time.time() - t0:.0f}s\n"
        f"- license: non-commercial (eval/research use only)\n"
    )
    (out / "summary.md").write_text(summary)
    log(summary)
    log(f"done — {n_crops} crops, {n_audit} audit; outputs in {out}")


# ---------------------------------------------------------------------------
# Fashionpedia train — HF streaming (T-104)
# ---------------------------------------------------------------------------

def process_fashionpedia_train(tagger: Tagger, out: Path, limit: int, offset: int) -> None:
    """HF detection-datasets/fashionpedia train split, streamed (no full download)."""
    from datasets import load_dataset
    from itertools import islice

    out.mkdir(parents=True, exist_ok=True)
    crops_dir = out / "crops"
    crops_dir.mkdir(exist_ok=True)
    manifest_path = out / "manifest.jsonl"
    pairs_path = out / "pairs.jsonl"
    audit_path = out / "audit.jsonl"
    done_path = out / "done.txt"
    done = set(done_path.read_text().splitlines()) if done_path.exists() else set()
    m_rows: list[str] = manifest_path.read_text().splitlines() if manifest_path.exists() else []
    a_rows: list[str] = audit_path.read_text().splitlines() if audit_path.exists() else []
    p_rows: list[str] = pairs_path.read_text().splitlines() if pairs_path.exists() else []
    n_crops = n_audit = n_skipped = n_fragmented = 0
    t0 = time.time()

    ds = load_dataset("detection-datasets/fashionpedia", split="train", streaming=True)
    names = ds.features["objects"]["category"].feature.names
    stream = islice(ds, offset, offset + limit if limit else None)
    for i, ex in enumerate(stream):
        image_id = str(ex.get("image_id", f"train_{offset + i}"))
        if image_id in done:
            continue
        raw = ex["image"]
        img = raw.convert("RGB") if isinstance(raw, Image.Image) else Image.open(io.BytesIO(raw)).convert("RGB")
        objs = ex.get("objects") or {}
        bboxes = objs.get("bbox") or []
        cats = objs.get("category") or []
        segs = objs.get("segmentation") or [None] * len(bboxes)
        garments: list[dict] = []
        for j in range(len(bboxes)):
            cat_id = cats[j] if j < len(cats) else None
            cat_name = names[int(cat_id)] if cat_id is not None and 0 <= int(cat_id) < len(names) else cat_id
            gt_slot, is_garment = resolve_gt(cat_name)
            if not is_garment:
                n_skipped += 1
                continue
            seg = segs[j] if j < len(segs) else None
            try:
                # HF detection-datasets bboxes are absolute xyxy; crop_garment
                # expects COCO xywh (T-104: first run had 0/40516 head==GT from
                # passing xyxy straight through).
                x1, y1, x2, y2 = [float(v) for v in bboxes[j][:4]]
                if x2 - x1 < 8 or y2 - y1 < 8:
                    n_skipped += 1
                    continue
                cropped = crop_garment(img, [x1, y1, x2 - x1, y2 - y1], seg or [])
            except Exception:  # noqa: BLE001
                n_skipped += 1
                continue
            if cropped is None:
                n_skipped += 1
                continue
            crop, masked, clean = cropped
            label = label_crop(tagger, crop)
            # HF detection-datasets train ships NO segmentation key — every
            # crop is a maskless bbox crop (worn, backgrounded). That is the
            # distribution the head fails on (head==GT 31.1% on run #2), so
            # gt_slot is the supervised label; the tagger fields are auxiliary
            # + the disagreement audit.
            reason = audit_reason(label, str(cat_name), gt_slot)
            # T-140 crop-quality gate (no-op when the row has no segmentation,
            # which is the norm on this split; future seg-carrying rows gated).
            if not clean:
                n_fragmented += 1
                reason = (reason + "; " if reason else "") + "fragmented mask — crop quality gate"
            bbox_id = str(j)
            rel = f"crops/{image_id}_{bbox_id}.jpg"
            crop.save(crops_dir / f"{image_id}_{bbox_id}.jpg", format="JPEG", quality=90)
            record = {
                "source": "fashionpedia-train",
                "image_id": image_id,
                "bbox_id": bbox_id,
                "gt_category": str(cat_name),
                "gt_slot": gt_slot,
                "mask": "none (HF train has no segmentation)",
                "mask_clean": clean,
                **label,
                "audit": bool(reason),
                "audit_reason": reason,
                "crop": rel,
            }
            m_rows.append(json.dumps(record))
            if reason:
                a_rows.append(json.dumps(record))
                n_audit += 1
            garments.append(record)
            n_crops += 1
        if garments:
            p_rows.append(json.dumps({"image_id": image_id, "garments": garments}))
        done.add(image_id)
        if (i + 1) % 25 == 0:
            done_path.write_text("\n".join(sorted(done)) + "\n")
            manifest_path.write_text("\n".join(m_rows) + "\n")
            audit_path.write_text("\n".join(a_rows) + "\n")
            pairs_path.write_text("\n".join(p_rows) + "\n")
            if (i + 1) % 100 == 0:
                log(f"[{i + 1}] {n_crops} crops, {n_audit} audit, {time.time() - t0:.0f}s")
    done_path.write_text("\n".join(sorted(done)) + "\n")
    manifest_path.write_text("\n".join(m_rows) + "\n")
    audit_path.write_text("\n".join(a_rows) + "\n")
    pairs_path.write_text("\n".join(p_rows) + "\n")
    total_crops = len(m_rows)
    total_audit = len(a_rows)
    summary = (
        f"# T-104 flywheel — fashionpedia train (streamed)\n\n"
        f"- images done: {len(done)} (skipped {n_skipped} parts/bad bboxes)\n"
        f"- crops: {total_crops} (this chunk {n_crops})\n"
        f"- audit queue: {total_audit} ({100 * total_audit / max(1, total_crops):.1f}%)\n"
        f"- fragmented-mask flags (T-140 gate): {n_fragmented}\n"
        f"- runtime: {time.time() - t0:.0f}s\n"
        f"- license: non-commercial (eval/research use only)\n"
    )
    (out / "summary.md").write_text(summary)
    log(summary)
    log(f"done — {n_crops} crops, {n_audit} audit; outputs in {out}")


# ---------------------------------------------------------------------------
# Polyvore item images — HF shards streamed (T-104)
# ---------------------------------------------------------------------------

def process_polyvore(tagger: Tagger, out: Path, limit: int, offset: int) -> None:
    """HF owj0421/polyvore item images (full-image crop) + category -> slot."""
    from datasets import load_dataset
    from itertools import islice

    out.mkdir(parents=True, exist_ok=True)
    crops_dir = out / "crops"
    crops_dir.mkdir(exist_ok=True)
    manifest_path = out / "manifest.jsonl"
    audit_path = out / "audit.jsonl"
    done_path = out / "done.txt"
    done = set(done_path.read_text().splitlines()) if done_path.exists() else set()
    m_rows: list[str] = manifest_path.read_text().splitlines() if manifest_path.exists() else []
    a_rows: list[str] = audit_path.read_text().splitlines() if audit_path.exists() else []
    n_crops = n_audit = n_skipped = 0
    t0 = time.time()

    ds = None
    for split in ("train", "data", "default"):
        try:
            ds = load_dataset("owj0421/polyvore", split=split, streaming=True)
            break
        except Exception:  # noqa: BLE001 — try the next split name
            continue
    if ds is None:
        raise SystemExit("owj0421/polyvore: no usable split (tried train/data/default)")
    stream = islice(ds, offset, offset + limit if limit else None)
    for i, ex in enumerate(stream):
        image_id = str(ex.get("item_id", f"pv_{offset + i}"))
        if image_id in done:
            continue
        cat = str(ex.get("category", ""))
        gt_slot = FPI_CAT_SLOT.get(cat)
        if gt_slot is None:
            n_skipped += 1
            done.add(image_id)
            continue
        raw = ex.get("image")
        if raw is None:
            n_skipped += 1
            done.add(image_id)
            continue
        try:
            img = raw.convert("RGB") if isinstance(raw, Image.Image) else Image.open(io.BytesIO(raw)).convert("RGB")
        except Exception:  # noqa: BLE001
            n_skipped += 1
            done.add(image_id)
            continue
        crop = img.resize((SIZE, SIZE), Image.BICUBIC)
        label = label_crop(tagger, crop)
        reason = audit_reason(label, cat, gt_slot)
        rel = f"crops/{image_id}.jpg"
        crop.save(crops_dir / f"{image_id}.jpg", format="JPEG", quality=90)
        record = {
            "source": "polyvore",
            "image_id": image_id,
            "gt_category": cat,
            "gt_slot": gt_slot,
            **label,
            "audit": bool(reason),
            "audit_reason": reason,
            "crop": rel,
        }
        m_rows.append(json.dumps(record))
        if reason:
            a_rows.append(json.dumps(record))
            n_audit += 1
        n_crops += 1
        done.add(image_id)
        if (i + 1) % 100 == 0:
            done_path.write_text("\n".join(sorted(done)) + "\n")
            manifest_path.write_text("\n".join(m_rows) + "\n")
            audit_path.write_text("\n".join(a_rows) + "\n")
            if (i + 1) % 1000 == 0:
                log(f"[{i + 1}] {n_crops} crops, {n_audit} audit, {time.time() - t0:.0f}s")
    done_path.write_text("\n".join(sorted(done)) + "\n")
    manifest_path.write_text("\n".join(m_rows) + "\n")
    audit_path.write_text("\n".join(a_rows) + "\n")
    total_crops = len(m_rows)
    total_audit = len(a_rows)
    summary = (
        f"# T-104 flywheel — polyvore items\n\n"
        f"- items done: {len(done)} (skipped {n_skipped} unmapped/no-image)\n"
        f"- crops: {total_crops} (this chunk {n_crops})\n"
        f"- audit queue: {total_audit} ({100 * total_audit / max(1, total_crops):.1f}%)\n"
        f"- runtime: {time.time() - t0:.0f}s\n"
        f"- license: non-commercial (eval/research use only)\n"
    )
    (out / "summary.md").write_text(summary)
    log(summary)
    log(f"done — {n_crops} crops, {n_audit} audit; outputs in {out}")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--source",
        default="fashionpedia",
        choices=["fashionpedia", "fpi", "fashionpedia-train", "polyvore"],
    )
    parser.add_argument("--limit", type=int, default=0, help="0 = all")
    parser.add_argument("--offset", type=int, default=0, help="resume window (image index)")
    parser.add_argument("--sam", action="store_true", help="SAM refine (unused: GT masks/polygons only)")
    args = parser.parse_args()
    if args.sam:
        log("--sam ignored — all current sources ship GT bboxes/polygons")
    log(f"loading tagger artifacts from {ART} ...")
    tagger = Tagger()
    log(f"ort providers: {tagger.providers}")
    out = ROOT / "flywheel" / args.source
    if args.source == "fashionpedia":
        process_fashionpedia(tagger, out, args.limit, args.offset)
    elif args.source == "fpi":
        process_fpi(tagger, out, args.limit, args.offset)
    elif args.source == "fashionpedia-train":
        process_fashionpedia_train(tagger, out, args.limit, args.offset)
    elif args.source == "polyvore":
        process_polyvore(tagger, out, args.limit, args.offset)
    else:  # pragma: no cover
        raise SystemExit(f"source {args.source} not implemented yet")


if __name__ == "__main__":
    main()
