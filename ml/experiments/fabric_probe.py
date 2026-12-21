#!/usr/bin/env python3
"""
Fabric signal probe — T-107 Phase A honest gate.
Run on a fresh Colab T4 (no local ONNX per high-compute policy):

    colab run --gpu T4 --session wren-t107-fabric-probe \
      --env GH_TOKEN=$(gh auth token) --timeout 3600 \
      ml/experiments/fabric_probe.py

Self-bootstrapping: pip deps, fetches the frozen MobileCLIP-S1 encoder from the
private `vision-v2` release (token auth), streams a capped labeled subset of HF
`Marqo/polyvore` (item_ID/category/text/image — T-094 join), mines fabric
keywords from item text, embeds with the frozen encoder, and fits per-class
one-vs-rest logistic probes.

Gate (pattern/fit zero-signal lesson applies — fabric may carry nothing):
  GO   -> mean one-vs-rest ROC-AUC >= 0.65 AND within-slot lift > 0.03
          (slot-proxy guard: leather is over-represented in shoes/bags, so
          within-slot separation is reported separately)
  NO-GO -> documented negative, no model ships.

Prints the eval JSON + "EVAL_B64:<base64>" to stdout (session-death-safe);
writes ml/artifacts/probes_fabric_eval.json on the VM.
"""
from __future__ import annotations

import base64
import io
import json
import os
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image

SEED = 20261218
MAX_PER_CLASS = 700
MIN_PER_CLASS = 200
MAX_NEGATIVES = 3000
MAX_ROWS_SEEN = 45000
SIZE = 256
MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)

# Ordered: first match wins multi-label ties ("wool coat" -> wool).
FABRIC_CLASSES = [
    "leather", "denim", "silk", "wool", "cotton", "suede",
    "knit", "lace", "velvet", "linen", "chiffon", "canvas",
]
SLOT_HINTS = {
    "shoe": "shoes", "boot": "shoes", "sneaker": "shoes", "sandal": "shoes",
    "bag": "accessory", "handbag": "accessory", "purse": "accessory",
    "jewel": "accessory", "necklace": "accessory", "earring": "accessory",
    "sunglass": "accessory", "watch": "accessory", "belt": "accessory",
    "top": "top", "shirt": "top", "tee": "top", "blouse": "top",
    "sweater": "top", "sweatshirt": "top", "hoodie": "top", "cardigan": "top",
    "dress": "dress", "gown": "dress",
    "pant": "bottom", "jean": "bottom", "trouser": "bottom",
    "legging": "bottom", "skirt": "bottom", "short": "bottom",
    "coat": "outerwear", "jacket": "outerwear", "blazer": "outerwear",
    "parka": "outerwear", "trench": "outerwear",
}


def pip_install() -> None:
    pkgs = ["-q", "datasets", "onnxruntime-gpu", "scikit-learn", "pillow"]
    print("pip " + " ".join(pkgs), flush=True)
    subprocess.run([sys.executable, "-m", "pip", "install", *pkgs], check=True)


def fetch_encoder() -> Path:
    """Download styleme_vision_v2.zip from the private vision-v2 release."""
    token = os.environ.get("GH_TOKEN")
    repo = os.environ.get("GH_REPO", "anaypurohit0907/StyleMe.ai")
    out = Path("/content/mobileclip_s1_image.onnx")
    if out.exists():
        return out
    hdr = {"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json"}
    url = f"https://api.github.com/repos/{repo}/releases"
    req = urllib.request.Request(url, headers=hdr)
    rel = json.load(urllib.request.urlopen(req))
    rid = next(r["id"] for r in rel if r["tag_name"] == "vision-v2")
    url = f"https://api.github.com/repos/{repo}/releases/{rid}/assets"
    assets = json.load(urllib.request.urlopen(urllib.request.Request(url, headers=hdr)))
    aid = next(a["id"] for a in assets if a["name"] == "styleme_vision_v2.zip")
    url = f"https://api.github.com/repos/{repo}/releases/assets/{aid}"
    req = urllib.request.Request(url, headers={**hdr, "Accept": "application/octet-stream"})
    zpath = Path("/content/styleme_vision_v2.zip")
    with urllib.request.urlopen(req) as r, open(zpath, "wb") as f:
        f.write(r.read())
    subprocess.run(["unzip", "-o", str(zpath), "mobileclip_s1_image.onnx", "-d", "/content/vision"], check=True)
    src = Path("/content/vision/mobileclip_s1_image.onnx")
    out.write_bytes(src.read_bytes())
    print(f"encoder ready: {out} ({out.stat().st_size/1e6:.0f} MB)", flush=True)
    return out


def slot_of(category: str) -> str:
    c = (category or "").lower()
    for k, v in SLOT_HINTS.items():
        if k in c:
            return v
    return "other"


def main() -> None:
    t0 = time.time()
    pip_install()
    import onnxruntime as ort
    from datasets import load_dataset
    from sklearn.linear_model import LogisticRegression
    from sklearn.metrics import roc_auc_score
    from sklearn.model_selection import StratifiedKFold

    enc = fetch_encoder()
    sess = ort.InferenceSession(
        str(enc), providers=["CUDAExecutionProvider", "CPUExecutionProvider"]
    )
    in_name = sess.get_inputs()[0].name

    def embed(img: Image.Image) -> np.ndarray:
        img = img.convert("RGB").resize((SIZE, SIZE), Image.BILINEAR)
        # T-161: MobileCLIP-S1 expects raw 0..1 (no mean/std normalization).
        x = np.asarray(img, dtype=np.float32) / 255.0
        x = x.transpose(2, 0, 1)[None]
        out = sess.run(None, {in_name: x})[0][0]
        return out / (np.linalg.norm(out) + 1e-9)

    dd = load_dataset("Marqo/polyvore", streaming=True)
    split = next(iter(dd)) if hasattr(dd, "keys") else None
    ds = dd[split] if split else dd
    print(f"Marqo/polyvore split: {split}", flush=True)

    per_class: dict[str, int] = {c: 0 for c in FABRIC_CLASSES}
    feats: list[np.ndarray] = []
    labels: list[str] = []
    slots: list[str] = []
    n_neg = 0
    n_seen = 0
    for row in ds:
        n_seen += 1
        if n_seen > MAX_ROWS_SEEN:
            break
        text = " ".join(filter(None, [str(row.get(k) or "") for k in ("title", "text")])).lower()
        label = next((c for c in FABRIC_CLASSES if c in text), None)
        if label:
            if per_class[label] >= MAX_PER_CLASS:
                continue
            per_class[label] += 1
        else:
            if n_neg >= MAX_NEGATIVES:
                continue
            n_neg += 1
            label = "__none__"
        img = row.get("image")
        if img is None:
            continue
        feats.append(embed(img))
        labels.append(label)
        slots.append(slot_of(str(row.get("category") or "")))
        if len(feats) % 250 == 0:
            print(f"seen={n_seen} embedded={len(feats)} {time.time()-t0:.0f}s", flush=True)

    keep = [c for c in FABRIC_CLASSES if per_class[c] >= MIN_PER_CLASS]
    X = np.stack(feats)
    y_arr, slot_arr = np.array(labels), np.array(slots)
    m = np.isin(y_arr, keep + ["__none__"])
    X, y_arr, slot_arr = X[m], y_arr[m], slot_arr[m]
    print(f"embeddings {X.shape}, classes kept: {keep}", flush=True)

    report: dict = {"n_items": int(len(y_arr)), "class_counts": per_class, "classes": {}}
    aucs, within_lifts = [], []
    for cls in keep:
        ybin = (y_arr == cls).astype(int)
        if ybin.sum() < MIN_PER_CLASS or ybin.sum() == len(ybin):
            continue
        probs = np.zeros(len(ybin))
        skf = StratifiedKFold(5, shuffle=True, random_state=SEED)
        for tr, te in skf.split(X, ybin):
            lr = LogisticRegression(max_iter=2000, C=1.0)
            lr.fit(X[tr], ybin[tr])
            probs[te] = lr.predict_proba(X[te])[:, 1]
        auc_all = float(roc_auc_score(ybin, probs))
        ok_slots = [
            s for s in set(slot_arr.tolist())
            if s != "other" and ((slot_arr == s) & (y_arr == cls)).sum() >= 30
        ]
        sub = np.isin(slot_arr, ok_slots)
        auc_slot = (
            float(roc_auc_score(ybin[sub], probs[sub]))
            if sub.sum() > 60 and 0 < ybin[sub].sum() < sub.sum()
            else None
        )
        report["classes"][cls] = {
            "n": int(ybin.sum()),
            "auc_overall": round(auc_all, 4),
            "auc_within_slot": round(auc_slot, 4) if auc_slot else None,
        }
        aucs.append(auc_all)
        if auc_slot:
            within_lifts.append(auc_slot - 0.5)
        print(f"{cls:10s} n={ybin.sum():4d} AUC={auc_all:.3f} within-slot={auc_slot}", flush=True)

    mean_auc = float(np.mean(aucs)) if aucs else 0.0
    mean_lift = float(np.mean(within_lifts)) if within_lifts else 0.0
    go = mean_auc >= 0.65 and mean_lift > 0.03
    report["gate"] = {
        "mean_auc_overall": round(mean_auc, 4),
        "mean_within_slot_lift": round(mean_lift, 4),
        "verdict": "GO" if go else "NO-GO",
        "rule": "mean AUC>=0.65 AND within-slot lift>0.03 (slot-proxy guard)",
        "elapsed_s": round(time.time() - t0, 1),
    }
    blob = json.dumps(report, indent=1)
    print(blob, flush=True)
    out = Path("/content/probes_fabric_eval.json")
    out.write_text(blob)
    print("EVAL_B64:" + base64.b64encode(blob.encode()).decode(), flush=True)


if __name__ == "__main__":
    main()
