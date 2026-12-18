#!/usr/bin/env python3
"""T-088 — cutout segmenter eval: shipped u2netp vs fashion-specific models.

Phone-independent benchmark on Fashionpedia val street crops with GT polygon
masks (same crop geometry as the T-096 flywheel: 15% pad, white composite,
256px). Every model sees the identical crop; predicted mask is compared to the
GT mask at 256px.

Candidates:
  - u2netp (SHIPPED baseline, apps/mobile/assets/vision/u2netp.onnx, 320px)
  - segformer_b2_clothes (HF mattmdjaga/segformer_b2_clothes — fashion parser)
  - isnet-general-use (DIS / IS-Net, rembg release — strong general matte)

Metrics per model: mean/median IoU, %IoU>=0.7, %empty (fallback), model size,
CPU latency (ms/crop, phone-like: onnxruntime CPU / torch CPU).

Usage (Colab, STYLEME_ROOT set, staged: raw/fashionpedia/val.parquet,
apps/mobile/assets/vision/u2netp.onnx, taxonomy.yaml not needed):
    python3 ml/experiments/segmenter_eval.py --limit 300
"""
from __future__ import annotations

import argparse
import io
import json
import os
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(os.environ.get("STYLEME_ROOT", "/content/StyleMe"))
SIZE = 256
SEG_SIZE = 320
MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)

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
    mask = np.zeros((h, w), dtype=bool)
    for poly in segs or []:
        if not poly:
            continue
        pts = [(float(poly[i]), float(poly[i + 1])) for i in range(0, len(poly) - 1, 2)]
        if len(pts) < 3:
            continue
        im = Image.new("L", (w, h), 0)
        ImageDraw.Draw(im).polygon(pts, fill=255)
        mask |= np.asarray(im) > 0
    return mask


def build_eval_set(limit: int, per_slot: int = 120, raw_crop: bool = False):
    """Fashionpedia val crops + GT masks at 256px (deterministic sample)."""
    import pyarrow.parquet as pq

    table = pq.read_table(str(ROOT / "raw" / "fashionpedia" / "val.parquet")).to_pylist()
    rng = np.random.RandomState(0)
    by_slot: dict[str, list] = {}
    for row in table:
        objs = row["objects"]
        for j in range(len(objs["bbox_id"])):
            slot = GT_SLOT_MAP_INT.get(int(objs["category"][j]))
            if slot is None:
                continue
            by_slot.setdefault(slot, []).append((row, j, slot))
    picked = []
    for slot, items in sorted(by_slot.items()):
        idx = rng.permutation(len(items))[:per_slot]
        for i in idx:
            picked.append(items[i])
    if limit:
        picked = picked[:limit]
    out = []
    for row, j, slot in picked:
        img = Image.open(io.BytesIO(row["image"]["bytes"])).convert("RGB")
        bb = row["objects"]["bbox"][j]
        segs_all = row["objects"].get("segmentation") or []
        segs = segs_all[j] if j < len(segs_all) else []
        x, y, bw, bh = (float(v) for v in bb[:4])
        pad_x, pad_y = bw * 0.15, bh * 0.15
        x0, y0 = max(0, int(x - pad_x)), max(0, int(y - pad_y))
        x1, y1 = min(img.width, int(x + bw + pad_x)), min(img.height, int(y + bh + pad_y))
        if x1 <= x0 or y1 <= y0:
            continue
        full_mask = mask_from_polygons(segs, img.width, img.height)
        region = img.crop((x0, y0, x1, y1))
        gm = full_mask[y0:y1, x0:x1]
        if not gm.any():
            continue
        if raw_crop:
            # Real capture condition: background stays in the frame.
            crop = region.convert("RGB").resize((SIZE, SIZE), Image.BICUBIC)
        else:
            alpha = Image.fromarray((gm * 255).astype(np.uint8), mode="L")
            comp = Image.new("RGBA", region.size, (255, 255, 255, 255))
            comp.paste(region, (0, 0), alpha)
            crop = comp.convert("RGB").resize((SIZE, SIZE), Image.BICUBIC)
        gt = np.asarray(
            Image.fromarray((gm * 255).astype(np.uint8)).resize((SIZE, SIZE), Image.BILINEAR)
        ) > 127
        out.append({"crop": crop, "gt": gt, "slot": slot})
    return out


# ---------------------------------------------------------------------------
# Model runners: each returns a bool mask at SIZE x SIZE
# ---------------------------------------------------------------------------

class U2NetP:
    name = "u2netp (shipped)"
    size_mb = 4.4

    def __init__(self, providers):
        import onnxruntime as ort

        self.sess = ort.InferenceSession(
            str(ROOT / "u2netp.onnx"), providers=providers
        )
        self.input_name = self.sess.get_inputs()[0].name

    def mask(self, crop: Image.Image) -> np.ndarray:
        small = crop.resize((SEG_SIZE, SEG_SIZE), Image.BILINEAR)
        arr = np.asarray(small, dtype=np.float32) / 255.0
        arr = (arr - MEAN) / STD
        tensor = np.transpose(arr, (2, 0, 1))[None].astype(np.float32)
        raw = np.asarray(self.sess.run(None, {self.input_name: tensor})[0], dtype=np.float32).ravel()
        span = float(raw.max() - raw.min()) or 1.0
        norm = (raw - raw.min()) / span
        return norm.reshape(SEG_SIZE, SEG_SIZE) > 0.5


class SegFormerClothes:
    name = "segformer_b2_clothes (fashion parser)"
    size_mb = 110.0
    # mattmdjaga/segformer_b2_clothes label set
    CLOTHES = {1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17}

    def __init__(self):
        from transformers import AutoImageProcessor, SegformerForSemanticSegmentation

        self.proc = AutoImageProcessor.from_pretrained("mattmdjaga/segformer_b2_clothes")
        self.model = SegformerForSemanticSegmentation.from_pretrained("mattmdjaga/segformer_b2_clothes").eval()
        self.device = "cuda" if __import__("torch").cuda.is_available() else "cpu"
        self.model.to(self.device)

    def mask(self, crop: Image.Image) -> np.ndarray:
        import torch

        dev = next(self.model.parameters()).device
        inputs = self.proc(images=crop, return_tensors="pt").to(dev)
        with torch.no_grad():
            logits = self.model(**inputs).logits
        up = torch.nn.functional.interpolate(
            logits, size=(SIZE, SIZE), mode="bilinear", align_corners=False
        )
        pred = up.argmax(dim=1)[0].cpu().numpy()
        return np.isin(pred, list(self.CLOTHES))


class ISNet:
    name = "isnet-general-use (DIS)"
    size_mb = 170.0

    def __init__(self, providers):
        import onnxruntime as ort

        path = ROOT / "isnet-general-use.onnx"
        self.sess = ort.InferenceSession(str(path), providers=providers)
        self.input_name = self.sess.get_inputs()[0].name

    def mask(self, crop: Image.Image) -> np.ndarray:
        # rembg isnet-general-use: 1024x1024 input, /255 then (x-0.5)/1.0
        isize = 1024
        small = crop.resize((isize, isize), Image.BILINEAR)
        arr = np.asarray(small, dtype=np.float32) / 255.0
        arr = (arr - 0.5) / 1.0
        tensor = np.transpose(arr, (2, 0, 1))[None].astype(np.float32)
        out = np.asarray(self.sess.run(None, {self.input_name: tensor})[0], dtype=np.float32).ravel()
        if out.min() < 0 or out.max() > 1:
            span = float(out.max() - out.min()) or 1.0
            out = (out - out.min()) / span
        return out.reshape(isize, isize) > 0.5


def iou(pred: np.ndarray, gt: np.ndarray) -> float:
    inter = np.logical_and(pred, gt).sum()
    union = np.logical_or(pred, gt).sum()
    return float(inter / union) if union else 0.0


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--limit", type=int, default=0)
    parser.add_argument("--per-slot", type=int, default=120)
    parser.add_argument("--latency-n", type=int, default=40)
    parser.add_argument("--raw-crop", action="store_true", help="keep background (real capture condition)")
    args = parser.parse_args()
    eval_set = build_eval_set(args.limit, args.per_slot, args.raw_crop)
    print(f"eval set: {len(eval_set)} crops", flush=True)
    results = {}

    import onnxruntime as ort

    providers = ["CPUExecutionProvider"]
    models = []
    try:
        models.append(U2NetP(providers))
    except Exception as e:  # noqa: BLE001
        print("u2netp load failed:", e)
    try:
        models.append(SegFormerClothes())
    except Exception as e:  # noqa: BLE001
        print("segformer load failed:", e)
    try:
        models.append(ISNet(providers))
    except Exception as e:  # noqa: BLE001
        print("isnet load failed:", e)

    for model in models:
        ious = []
        empty = 0
        t0 = time.time()
        for item in eval_set:
            try:
                pred = model.mask(item["crop"])
            except Exception as e:  # noqa: BLE001
                print(model.name, "err", str(e)[:80])
                continue
            if pred.shape != (SIZE, SIZE):
                pred = np.asarray(
                    Image.fromarray((pred * 255).astype(np.uint8)).resize((SIZE, SIZE), Image.NEAREST)
                ) > 127
            if not pred.any():
                empty += 1
            ious.append(iou(pred, item["gt"]))
        # CPU latency probe on a subset (phone-like)
        lat = []
        if not isinstance(model, SegFormerClothes):
            for item in eval_set[: args.latency_n]:
                t1 = time.time()
                model.mask(item["crop"])
                lat.append((time.time() - t1) * 1000)
        else:
            # torch CPU latency on a small subset
            import torch

            model.model.to("cpu")
            for item in eval_set[:10]:
                t1 = time.time()
                model.mask(item["crop"])
                lat.append((time.time() - t1) * 1000)
            model.model.to(model.device)
        arr = np.array(ious) if ious else np.array([0.0])
        results[model.name] = {
            "n": int(len(ious)),
            "size_mb": model.size_mb,
            "mean_iou": round(float(arr.mean()), 3),
            "median_iou": round(float(np.median(arr)), 3),
            "pct_iou_ge_07": round(float((arr >= 0.7).mean() * 100), 1),
            "pct_empty": round(100.0 * empty / max(1, len(ious)), 1),
            "cpu_ms_mean": round(float(np.mean(lat)), 0) if lat else None,
            "wall_s": round(time.time() - t0, 0),
        }
        print(model.name, results[model.name], flush=True)

    out = ROOT / ("segmenter_eval_raw.json" if args.raw_crop else "segmenter_eval.json")
    out.write_text(json.dumps(results, indent=1))
    print("wrote", out)


if __name__ == "__main__":
    main()
