#!/usr/bin/env python3
"""
Fabric signal probe — T-107 Phase A honest gate.

Run on a Colab T4 (no local ONNX per high-compute policy):
    python ml/experiments/fabric_probe.py

Stages a capped subset of HF `Marqo/polyvore` (94,096 items with image bytes +
text), mines fabric keywords from item text (coverage verified on the 251k
metadata twin: 22.5% of items carry a fabric term), embeds items with the
frozen MobileCLIP-S1 ONNX encoder, and fits per-class one-vs-rest logistic
probes on the frozen embeddings.

Gate (the pattern/fit zero-signal lesson applies — fabric may carry nothing):
  GO   -> mean one-vs-rest ROC-AUC >= 0.65 AND within-slot AUC lift > 0.03
          (fabric must not be a slot proxy: leather is over-represented in
          shoes/bags, so we report within-slot separation separately)
  NO-GO -> documented negative, no model ships (probes_fabric_eval.json only)

Writes ml/artifacts/probes_fabric_eval.json. Deterministic seed, capped
per-class sampling so no GPU-hours blowup: ~10 classes x <=800 items.
"""
from __future__ import annotations

import json
import os
import random
from pathlib import Path

import numpy as np
import onnxruntime as ort
from PIL import Image
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import StratifiedKFold

ROOT = Path(os.environ.get("STYLEME_ROOT", "/content/StyleMe"))
OUT = ROOT / "artifacts" / "probes_fabric_eval.json"
OUT.parent.mkdir(parents=True, exist_ok=True)

SEED = 20261218
MAX_PER_CLASS = 800
MIN_PER_CLASS = 200
SIZE = 256
MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)

# Ordered by confidence: earlier terms win multi-label ties (wool coat vs coat).
# Classes must reach MIN_PER_CLASS in the staged subset or they are dropped.
FABRIC_CLASSES = [
    "leather", "denim", "silk", "wool", "cotton", "suede",
    "knit", "lace", "velvet", "linen", "chiffon", "canvas",
]
# Coarse category of the source item -> used for the slot-controlled read.
# Marqo/polyvore `category` is free text; map the common ones, rest -> other.
SLOT_HINTS = {
    "shoe": "shoes", "shoes": "shoes", "boot": "shoes", "sneaker": "shoes",
    "bag": "accessory", "handbag": "accessory", "purse": "accessory",
    "jewelry": "accessory", "necklace": "accessory", "earring": "accessory",
    "sunglass": "accessory", "watch": "accessory",
    "top": "top", "shirt": "top", "tee": "top", "blouse": "top", "sweater": "top",
    "sweatshirt": "top", "hoodie": "top", "cardigan": "top", "knit": "top",
    "dress": "dress", "gown": "dress",
    "pant": "bottom", "jean": "bottom", "trouser": "bottom", "legging": "bottom",
    "skirt": "bottom", "short": "bottom",
    "coat": "outerwear", "jacket": "outerwear", "blazer": "outerwear",
    "outerwear": "outerwear", "parka": "outerwear", "trench": "outerwear",
}


def slot_of(category: str) -> str:
    c = (category or "").lower()
    for k, v in SLOT_HINTS.items():
        if k in c:
            return v
    return "other"


def stage_items() -> list[dict]:
    """Stage capped labeled subset from HF Marqo/polyvore (streaming)."""
    from datasets import load_dataset  # heavy import: Colab only

    ds = load_dataset("Marqo/polyvore", split="validation", streaming=True)
    per_class: dict[str, list[dict]] = {c: [] for c in FABRIC_CLASSES}
    negatives: list[dict] = []
    rng = random.Random(SEED)
    n_seen = 0
    for row in ds:
        n_seen += 1
        text = " ".join(filter(None, [row.get("title", ""), row.get("text", "")])).lower()
        cat = row.get("category", "")
        item = {"text": text, "category": cat}
        label = None
        for c in FABRIC_CLASSES:
            if c in text:
                label = c
                break
        if label:
            if len(per_class[label]) < MAX_PER_CLASS:
                per_class[label].append(item)
        elif len(negatives) < 4000:
            negatives.append(item)
        if n_seen >= 60000 and all(len(v) >= MIN_PER_CLASS for v in per_class.values()):
            break
    print(f"staged from {n_seen} streamed rows", flush=True)
    items = []
    for c, rows in per_class.items():
        if len(rows) >= MIN_PER_CLASS:
            for r in rows:
                r["label"] = c
                items.append(r)
        else:
            print(f"drop class {c}: only {len(rows)} items", flush=True)
    return items, negatives[: len(items) // 2]


def embed(session: ort.InferenceSession, img: Image.Image) -> np.ndarray:
    img = img.convert("RGB").resize((SIZE, SIZE), Image.BILINEAR)
    x = np.asarray(img, dtype=np.float32) / 255.0
    x = (x - MEAN) / STD
    x = x.transpose(2, 0, 1)[None]
    out = session.run(None, {"input": x})[0][0]
    return out / (np.linalg.norm(out) + 1e-9)


def main() -> None:
    rng = np.random.RandomState(SEED)
    onnx_path = ROOT / "artifacts" / "mobileclip_s1_image.onnx"
    session = ort.InferenceSession(str(onnx_path), providers=["CUDAExecutionProvider", "CPUExecutionProvider"])

    # Reuse Yves's Marqo staging if present (T-104 overlap), else stream fresh.
    items, negatives = stage_items()
    print(f"{len(items)} labeled + {len(negatives)} negative items", flush=True)

    feats, labels, slots = [], [], []
    from datasets import load_dataset

    ds = load_dataset("Marqo/polyvore", split="validation", streaming=True)
    by_text: dict[str, dict] = {it["text"]: it for it in items + negatives}
    n_emb = 0
    for row in ds:
        text = " ".join(filter(None, [row.get("title", ""), row.get("text", "")])).lower()
        if text not in by_text:
            continue
        img = row.get("image")
        if img is None:
            continue
        feats.append(embed(session, img))
        labels.append(by_text[text]["label"])
        slots.append(slot_of(by_text[text]["category"]))
        n_emb += 1
        if n_emb % 500 == 0:
            print(f"embedded {n_emb}", flush=True)
        if n_emb >= len(by_text):
            break
    X = np.stack(feats)
    y = np.array(labels)
    slot = np.array(slots)
    print(f"embeddings: {X.shape}", flush=True)

    report: dict = {"n_items": int(len(y)), "classes": {}, "gate": {}}
    aucs = []
    for cls in sorted(set(y)):
        mask = (y == cls) | (slot != "other")  # within-slot one-vs-rest
        # class separation overall
        ybin = (y == cls).astype(int)
        skf = StratifiedKFold(5, shuffle=True, random_state=SEED)
        probs = np.zeros(len(ybin))
        for tr, te in skf.split(X, ybin):
            lr = LogisticRegression(max_iter=2000, C=1.0)
            lr.fit(X[tr], ybin[tr])
            probs[te] = lr.predict_proba(X[te])[:, 1]
        auc_all = float(roc_auc_score(ybin, probs))
        # within-slot (drop 'other', drop slots with <30 items of the class)
        sub = np.isin(slot, [s for s in set(slot) if s != "other" and ((slot == s) & (y == cls)).sum() >= 30])
        auc_slot = float(roc_auc_score(ybin[sub], probs[sub])) if sub.sum() > 60 else None
        report["classes"][cls] = {
            "n": int(ybin.sum()),
            "auc_overall": round(auc_all, 4),
            "auc_within_slot": round(auc_slot, 4) if auc_slot else None,
        }
        aucs.append(auc_all)
        print(f"{cls:10s} n={ybin.sum():4d} AUC={auc_all:.3f} within-slot={auc_slot}", flush=True)

    mean_auc = float(np.mean(aucs))
    within = [c["auc_within_slot"] for c in report["classes"].values() if c["auc_within_slot"]]
    mean_within = float(np.mean(within)) if within else 0.0
    majority = max(np.bincount(y)) / len(y)
    go = mean_auc >= 0.65 and (mean_within - 0.5) > 0.03
    report["gate"] = {
        "mean_auc_overall": round(mean_auc, 4),
        "mean_auc_within_slot": round(mean_within, 4),
        "majority_baseline": round(float(majority), 4),
        "verdict": "GO" if go else "NO-GO",
        "rule": "mean AUC>=0.65 AND within-slot lift>0.03 (slot-proxy guard)",
    }
    print(json.dumps(report["gate"], indent=1), flush=True)
    OUT.write_text(json.dumps(report, indent=1))
    print("wrote", OUT, flush=True)


if __name__ == "__main__":
    main()
