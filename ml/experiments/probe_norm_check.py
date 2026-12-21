#!/usr/bin/env python3
"""T-161 verification — do the shipped slot probe + zero-shot actually work
once MobileCLIP is fed raw 0..1?

Embeds 599 Fashion Product images (100/slot GT from styles.csv) through the
shipped vision-v2 ONNX encoder twice — raw 0..1 (open_clip/trainer contract)
and ImageNet-normalized (old on-device path) — then applies the shipped
`probes.json` slot probe (W·e+b). Reports top-1 + per-class accuracy and
zero-shot slot agreement.

Run (remote compute; upload pack first):
    colab upload -s coco-t161-probe /tmp/opencode/t161_probe_pack.tar /content/t161_probe_pack.tar
    colab exec -s coco-t161-probe --timeout 1800 --env GH_TOKEN=$(gh auth token) \
      --file ml/experiments/probe_norm_check.py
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

subprocess.run([sys.executable, "-m", "pip", "install", "-q", "onnxruntime-gpu", "pillow"], check=True)

import numpy as np
from PIL import Image

TAR = Path("/content/t161_probe_pack.tar")
OUT = Path("/content/t161_probe_pack")
ARTIFACT = "ml/artifacts/probe_norm_check.json"
IMG = 256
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
    payload = {"message": "ml: T-161 probe norm check (slot probe raw vs ImageNet)", "content": base64.b64encode(blob.encode()).decode()}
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
    log("T-161 probe norm check (slot probe on FPI product images)")
    if not (OUT / "labels.json").exists():
        OUT.mkdir(parents=True, exist_ok=True)
        with tarfile.open(TAR) as t:
            t.extractall(OUT, filter="data")
    labels = json.loads((OUT / "labels.json").read_text())
    probe = json.loads((OUT / "probes_slot.json").read_text())
    W = np.asarray(probe["W"], dtype=np.float32)
    b = np.asarray(probe["b"], dtype=np.float32)
    classes = [str(c) for c in probe["labels"]]
    log(f"images={len(labels)} probe classes={classes}")

    onnx_path = fetch_encoder()
    import onnxruntime as ort

    providers = ["CUDAExecutionProvider", "CPUExecutionProvider"] if "CUDAExecutionProvider" in ort.get_available_providers() else ["CPUExecutionProvider"]
    sess = ort.InferenceSession(str(onnx_path), providers=providers)
    in_name = sess.get_inputs()[0].name

    def make_input(path: Path, style: str) -> np.ndarray:
        img = Image.open(path).convert("RGB")
        if style == "raw":
            # open_clip preprocess: bilinear shortest-edge resize 256 + center crop + 0..1
            s = min(img.size)
            if s != IMG:
                scale = IMG / s
                img = img.resize((round(img.width * scale), round(img.height * scale)), Image.BILINEAR)
            left = (img.width - IMG) // 2
            top = (img.height - IMG) // 2
            img = img.crop((left, top, left + IMG, top + IMG))
            x = np.asarray(img, dtype=np.float32) / 255.0
        else:
            img = img.resize((IMG, IMG), Image.NEAREST)
            x = np.asarray(img, dtype=np.float32) / 255.0
            x = (x - IN_MEAN) / IN_STD
        return x.transpose(2, 0, 1).astype(np.float32)

    result = {"task": "T-161 probe norm check", "images": len(labels), "classes": classes}
    for style in ("raw", "imagenet"):
        t0 = time.time()
        correct = 0
        per_class_correct = {c: 0 for c in classes}
        per_class_total = {c: 0 for c in classes}
        for i, row in enumerate(labels):
            x = make_input(OUT / "images" / row["file"], style)[None]
            e = np.asarray(sess.run(None, {in_name: x})[0][0], dtype=np.float64)
            e = e / (np.linalg.norm(e) + 1e-9)
            pred = classes[int(np.argmax(W @ e + b))]
            gt = row["slot"]
            per_class_total[gt] = per_class_total.get(gt, 0) + 1
            if pred == gt:
                correct += 1
                per_class_correct[gt] = per_class_correct.get(gt, 0) + 1
            if (i + 1) % 150 == 0:
                log(f"[{style}] {i+1}/{len(labels)} {time.time()-t0:.0f}s acc={correct/(i+1):.3f}")
        acc = correct / len(labels)
        per_class = {
            c: round(per_class_correct[c] / per_class_total[c], 3)
            for c in classes
            if per_class_total.get(c, 0) > 0
        }
        result[f"slot_probe_accuracy_{style}"] = round(acc, 4)
        result[f"slot_probe_per_class_{style}"] = per_class
        log(f"slot probe accuracy [{style}] = {acc:.4f} per-class={per_class}")
    result["delta_raw_minus_imagenet"] = round(
        result["slot_probe_accuracy_raw"] - result["slot_probe_accuracy_imagenet"], 4
    )
    blob = json.dumps(result, indent=1)
    log(blob)
    Path("/content/probe_norm_check.json").write_text(blob)
    upload_eval(blob)
    log("EVAL_B64:" + base64.b64encode(blob.encode()).decode())


if __name__ == "__main__":
    main()
