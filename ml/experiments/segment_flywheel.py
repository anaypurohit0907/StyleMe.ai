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

# Fashionpedia fine-grained category -> our 6-slot taxonomy. GT is the audit
# side only: a disagreement between GT slot and tagger slot is a queue flag,
# never a silent override.
GT_SLOT_MAP: dict[str, str] = {
    "shirt, blouse": "top",
    "top, t-shirt, sweatshirt": "top",
    "sweater": "top",
    "cardigan": "outerwear",
    "jacket": "outerwear",
    "vest": "outerwear",
    "pants": "bottom",
    "shorts": "bottom",
    "skirt": "bottom",
    "dress": "dress",
    "romper": "dress",
    "coat": "outerwear",
    "gloves": "accessory",
    "scarf": "accessory",
    "sock": "accessory",
    "tights, leggings": "bottom",
    "shoe": "shoes",
    "bag, wallet": "accessory",
    "hat": "accessory",
    "tie": "accessory",
    "belt": "accessory",
    "sunglasses": "accessory",
    "headband, head covering, hair accessory": "accessory",
    "jewelry": "accessory",
}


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
        self.sess = ort.InferenceSession(str(ART / "mobileclip_s1_image.onnx"), providers=["CPUExecutionProvider"])
        self.input_name = self.sess.get_inputs()[0].name
        self.prompt_emb = np.load(ART / "prompt_embeddings.npy").astype(np.float32)
        self.taxonomy = json.loads((ART / "taxonomy.json").read_text())
        self.probes = json.loads((ART / "probes.json").read_text())
        self.slot_session = ort.InferenceSession(str(ART / "slot_product_mobilenet.onnx"), providers=["CPUExecutionProvider"])
        self.subtype_session = ort.InferenceSession(str(ART / "subtype_mobilenet.onnx"), providers=["CPUExecutionProvider"])
        self.slot_meta = json.loads((ART / "slot_product_mobilenet.json").read_text())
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
        small = im.resize((SIZE, SIZE), Image.BICUBIC)
        arr = np.asarray(small, dtype=np.float32) / 255.0
        arr = (arr - MEAN) / STD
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
        "pattern": tagger.zero_shot(e, "pattern") or "solid",
        "fit": tagger.zero_shot(e, "fit") or "regular",
        "season": tagger.zero_shot(e, "seasons") or "all",
        "material": tagger.zero_shot(e, "materials") or "medium",
    }


def audit_reason(label: dict, gt_category: str) -> str | None:
    """Confidence gate + disagreement audit (guardrail: never auto-trust)."""
    reasons: list[str] = []
    if label["slot_conf"] < SLOT_CONF_MIN:
        reasons.append(f"slot conf {label['slot_conf']} < {SLOT_CONF_MIN}")
    if label["slot_probe"] and label["slot_probe"] != label["slot"]:
        reasons.append(f"probe slot {label['slot_probe']} != head {label['slot']}")
    gt_slot = GT_SLOT_MAP.get(gt_category)
    if gt_slot and gt_slot != label["slot"]:
        reasons.append(f"GT '{gt_category}' -> {gt_slot} != head {label['slot']}")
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


def crop_garment(img: Image.Image, bbox: list, segs: list) -> tuple[Image.Image, bool] | None:
    """GT bbox + GT mask -> padded white-composite crop (256px).

    Returns (crop, masked). When the GT mask is empty (occluded/small
    objects), falls back to the raw bbox crop — the audit queue flags it
    instead of dropping the garment.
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
        return region.convert("RGB").resize((SIZE, SIZE), Image.BICUBIC), False
    alpha = Image.fromarray((mask * 255).astype(np.uint8), mode="L")
    comp = Image.new("RGBA", region.size, (255, 255, 255, 255))
    comp.paste(region, (0, 0), alpha)
    return comp.convert("RGB").resize((SIZE, SIZE), Image.BICUBIC), True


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
    n_crops = n_audit = n_skipped = 0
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
            try:
                cropped = crop_garment(img, objs["bbox"][j], objs["segmentation"][j])
            except Exception:  # noqa: BLE001 — one bad bbox must not sink the image
                n_skipped += 1
                continue
            if cropped is None:
                n_skipped += 1
                continue
            crop, masked = cropped
            label = label_crop(tagger, crop)
            reason = audit_reason(label, str(objs["category"][j]))
            if not masked:
                reason = (reason + "; " if reason else "") + "gt mask empty — raw bbox crop"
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
        f"- runtime: {time.time() - t0:.0f}s\n"
        f"- license: non-commercial (eval/research only)\n"
    )
    (out / "summary.md").write_text(summary)
    log(summary)
    log(f"done — {n_crops} crops, {n_audit} audit; outputs in {out}")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", default="fashionpedia", choices=["fashionpedia"])
    parser.add_argument("--limit", type=int, default=0, help="0 = all")
    parser.add_argument("--offset", type=int, default=0, help="resume window (image index)")
    parser.add_argument("--sam", action="store_true", help="SAM refine (phase 2; unused for fashionpedia GT masks)")
    args = parser.parse_args()
    if args.sam:
        log("--sam ignored in phase 1 (fashionpedia ships GT masks); phase 2 wires it")
    log(f"loading tagger artifacts from {ART} ...")
    tagger = Tagger()
    out = ROOT / "flywheel" / args.source
    if args.source == "fashionpedia":
        process_fashionpedia(tagger, out, args.limit, args.offset)
    else:  # pragma: no cover — phase 2 sources
        raise SystemExit(f"source {args.source} not implemented yet")


if __name__ == "__main__":
    main()
