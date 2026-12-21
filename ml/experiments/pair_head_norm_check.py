#!/usr/bin/env python3
"""T-161 diagnostic — does the ONNX preprocessing norm mismatch degrade the
shipped pair-coherence head on-device?

Training (T-080/T-095/T-141) embedded crops with open_clip's `preprocess`
(CLIP mean/std, bicubic resize); the mobile ONNX path (`onnx-tagger.ts`)
normalizes with ImageNet mean/std + nearest-neighbour stretch. This script
embeds the same flywheel pair crops BOTH ways through the shipped ONNX encoder
and scores the shipped union pair-head (`packages/engine/src/pair-head-weights.ts`
weights copied into the pack) on the same pairs.

Run (remote compute; upload pack first):
    colab upload -s coco-t161 /tmp/opencode/t161_pack.tar /content/t161_pack.tar
    colab exec -s coco-t161 --timeout 1800 --env GH_TOKEN=$(gh auth token) \
      --file ml/experiments/pair_head_norm_check.py
"""
from __future__ import annotations

import base64
import json
import os
import subprocess
import sys
import tarfile
import time
import urllib.request
from pathlib import Path

subprocess.run(
    [sys.executable, "-m", "pip", "install", "-q", "onnxruntime-gpu", "scikit-learn", "pillow"],
    check=True,
)

import numpy as np
from PIL import Image
from sklearn.metrics import roc_auc_score

TAR = Path("/content/t161_pack.tar")
OUT = Path("/content/t161_pack")
ARTIFACT = "ml/artifacts/pair_head_norm_check.json"
IMG = 256
# T-161: open_clip MobileCLIP-S1 preprocess is RAW 0..1 (Normalize mean=0/std=1,
# bilinear resize 256 + center crop) — what every trainer used.
# onnx-tagger.ts / serve_tagger.py (current on-device path) feeds ImageNet norm.
IN_MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
IN_STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)


def log(msg: str) -> None:
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)


def fetch_encoder() -> Path:
    token = os.environ.get("GH_TOKEN")
    repo = os.environ.get("GH_REPO", "anaypurohit0907/StyleMe.ai")
    out = Path("/content/mobileclip_s1_image.onnx")
    if out.exists():
        return out
    hdr = {"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json"}
    rel = json.load(urllib.request.urlopen(urllib.request.Request(f"https://api.github.com/repos/{repo}/releases", headers=hdr)))
    rid = next(r["id"] for r in rel if r["tag_name"] == "vision-v2")
    assets = json.load(urllib.request.urlopen(urllib.request.Request(f"https://api.github.com/repos/{repo}/releases/{rid}/assets", headers=hdr)))
    aid = next(a["id"] for a in assets if a["name"] == "styleme_vision_v2.zip")
    req = urllib.request.Request(f"https://api.github.com/repos/{repo}/releases/assets/{aid}", headers={**hdr, "Accept": "application/octet-stream"})
    zpath = Path("/content/styleme_vision_v2.zip")
    with urllib.request.urlopen(req) as r, open(zpath, "wb") as f:
        f.write(r.read())
    subprocess.run(["unzip", "-o", str(zpath), "mobileclip_s1_image.onnx", "-d", "/content/vision"], check=True)
    out.write_bytes(Path("/content/vision/mobileclip_s1_image.onnx").read_bytes())
    return out


def upload_eval(blob: str) -> None:
    token = os.environ.get("GH_TOKEN")
    repo = os.environ.get("GH_REPO", "anaypurohit0907/StyleMe.ai")
    if not token:
        return
    import urllib.error

    url = f"https://api.github.com/repos/{repo}/contents/{ARTIFACT}"
    hdr = {"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json"}
    payload = {"message": "ml: T-161 pair-head norm check (CLIP vs ImageNet preprocessing)", "content": base64.b64encode(blob.encode()).decode()}
    try:
        meta = json.load(urllib.request.urlopen(urllib.request.Request(url, headers=hdr)))
        payload["sha"] = meta["sha"]
    except urllib.error.HTTPError as e:
        if e.code != 404:
            return
    req = urllib.request.Request(url, data=json.dumps(payload).encode(), headers={**hdr, "Content-Type": "application/json"}, method="PUT")
    try:
        json.load(urllib.request.urlopen(req))
        log("EVAL_UPLOADED")
    except Exception as e:  # noqa: BLE001
        log(f"upload failed: {e}")


def main() -> None:
    log("T-161 pair-head preprocessing norm check")
    if not (OUT / "pairs.json").exists():
        OUT.mkdir(parents=True, exist_ok=True)
        with tarfile.open(TAR) as t:
            t.extractall(OUT, filter="data")
    pairs = json.loads((OUT / "pairs.json").read_text())
    weights = json.loads((OUT / "weights.json").read_text())
    w = np.asarray(weights["w"], dtype=np.float64)
    b = float(weights["b"])
    log(f"pairs={len(pairs)} weights={len(w)} bias={b:.4f}")

    onnx_path = fetch_encoder()
    import onnxruntime as ort

    providers = ["CUDAExecutionProvider", "CPUExecutionProvider"] if "CUDAExecutionProvider" in ort.get_available_providers() else ["CPUExecutionProvider"]
    sess = ort.InferenceSession(str(onnx_path), providers=providers)
    in_name = sess.get_inputs()[0].name
    log(f"providers={sess.get_providers()}")

    all_crops = sorted({p for row in pairs for p in (row["a"], row["b"])})
    # ONNX model has a fixed batch dim of 1; cap crops for a bounded CPU run.
    crops = all_crops[:600]
    crop_set = set(crops)
    pairs = [row for row in pairs if row["a"] in crop_set and row["b"] in crop_set]
    log(f"unique crops={len(crops)} (of {len(all_crops)}), pairs kept={len(pairs)}")

    def make_input(path: Path, style: str) -> np.ndarray:
        img = Image.open(path).convert("RGB")
        if style == "raw":
            # open_clip preprocess: bilinear resize 256 + center crop 256 + ToTensor (0..1, NO norm)
            s = min(img.size)
            if s != IMG:
                scale = IMG / s
                img = img.resize((round(img.width * scale), round(img.height * scale)), Image.BILINEAR)
            left = (img.width - IMG) // 2
            top = (img.height - IMG) // 2
            img = img.crop((left, top, left + IMG, top + IMG))
            x = np.asarray(img, dtype=np.float32) / 255.0
        else:
            # onnx-tagger.ts resizeRgba: nearest-neighbour stretch + ImageNet norm
            img = img.resize((IMG, IMG), Image.NEAREST)
            x = np.asarray(img, dtype=np.float32) / 255.0
            x = (x - IN_MEAN) / IN_STD
        return x.transpose(2, 0, 1).astype(np.float32)

    embs = {"raw": {}, "imagenet": {}}
    t0 = time.time()
    for style in ("raw", "imagenet"):
        for i, name in enumerate(crops):
            batch = make_input(OUT / "crops" / name, style)[None]
            v = np.asarray(sess.run(None, {in_name: batch})[0][0], dtype=np.float64)
            embs[style][name] = v / (np.linalg.norm(v) + 1e-9)
            if (i + 1) % 100 == 0:
                log(f"[{style}] embedded {i+1}/{len(crops)} {time.time()-t0:.0f}s")
    cos = [float(np.dot(embs["raw"][n], embs["imagenet"][n])) for n in crops]
    log(f"mean crop cosine raw-vs-imagenet={np.mean(cos):.4f} min={np.min(cos):.4f}")

    y = np.array([row["label"] for row in pairs])
    result = {
        "task": "T-161 pair-head preprocessing norm check",
        "pack": {"pairs": len(pairs), "positives": int(y.sum()), "crops": len(crops)},
        "crop_embedding_cosine_raw_vs_imagenet": {"mean": round(float(np.mean(cos)), 4), "min": round(float(np.min(cos)), 4)},
        "note": "weights = shipped T-141 union pair-head; raw = open_clip/trainer contract (T-161), imagenet = current on-device path; pairs sampled from flywheel combined pairs (relative comparison is the signal)",
    }
    for style in ("raw", "imagenet"):
        z = []
        for row in pairs:
            e1 = embs[style][row["a"]]
            e2 = embs[style][row["b"]]
            feat = np.concatenate([e1, e2, np.abs(e1 - e2)])
            z.append(float(w @ feat + b))
        auc = float(roc_auc_score(y, z))
        result[f"pair_head_auc_{style}_norm"] = round(auc, 4)
        log(f"pair-head AUC [{style} norm] = {auc:.4f}")
    result["delta_imagenet_minus_raw"] = round(result["pair_head_auc_imagenet_norm"] - result["pair_head_auc_raw_norm"], 4)
    blob = json.dumps(result, indent=1)
    log(blob)
    Path("/content/pair_head_norm_check.json").write_text(blob)
    upload_eval(blob)
    log("EVAL_B64:" + base64.b64encode(blob.encode()).decode())


if __name__ == "__main__":
    main()
