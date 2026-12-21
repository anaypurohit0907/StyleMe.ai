#!/usr/bin/env python3
"""T-160 — verify T-113 register discrepancy: ONNX-vs-torch parity + preprocessing.

Runs the exact T-113 arm-b register battery on the same T-113 labeled pack
under three embedding paths:
  A. torch open_clip MobileCLIP-S1 with `preprocess` (CLIP mean/std, Resize/CenterCrop/BICUBIC)
  B. ONNX `mobileclip_s1_image.onnx` fed the open_clip-preprocess tensor (the
     input notebook-01 parity-tested)
  C. ONNX fed the current probe/mobile preprocessing (ImageNet mean/std,
     stretch-resize 256x256 BILINEAR)

Reports outfit-embedding cosine parity between paths and per-class/mean AUC +
within-group lift for each battery. Artifact uploaded to
ml/artifacts/register_baseline_check.json when GH_TOKEN is set.
"""
from __future__ import annotations

import argparse
import base64
import io
import json
import os
import subprocess
import sys
import tarfile
import time
import urllib.error
import urllib.request
import zipfile
from pathlib import Path

import numpy as np
from PIL import Image

SEED = 20261219
MIN_PER_CLASS = 200
SIZE = 256
IMAGENET_MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
IMAGENET_STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)


def log(msg: str) -> None:
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)


def probe_battery(name: str, classes: list[str], X, y, group) -> dict:
    from sklearn.linear_model import LogisticRegression
    from sklearn.metrics import roc_auc_score
    from sklearn.model_selection import StratifiedKFold

    report: dict = {"n_items": int(len(y)), "classes": {}}
    aucs, lifts = [], []
    for cls in classes:
        ybin = (y == cls).astype(int)
        n = int(ybin.sum())
        if n < MIN_PER_CLASS or n == len(ybin):
            continue
        probs = np.zeros(len(ybin))
        skf = StratifiedKFold(5, shuffle=True, random_state=SEED)
        for tr, te in skf.split(X, ybin):
            lr = LogisticRegression(max_iter=2000, C=1.0).fit(X[tr], ybin[tr])
            probs[te] = lr.predict_proba(X[te])[:, 1]
        auc_all = float(roc_auc_score(ybin, probs))
        ok_groups = [g for g in set(group.tolist()) if g != "other" and ((group == g) & (y == cls)).sum() >= 20]
        sub = np.isin(group, ok_groups)
        auc_grp = float(roc_auc_score(ybin[sub], probs[sub])) if sub.sum() > 40 and 0 < ybin[sub].sum() < sub.sum() else None
        report["classes"][cls] = {"n": n, "auc_overall": round(auc_all, 4), "auc_within_group": round(auc_grp, 4) if auc_grp else None}
        aucs.append(auc_all)
        if auc_grp:
            lifts.append(auc_grp - 0.5)
        log(f"[{name}] {cls:13s} n={n:4d} AUC={auc_all:.3f} within-group={auc_grp}")
    report["gate"] = {
        "mean_auc_overall": round(float(np.mean(aucs)) if aucs else 0.0, 4),
        "mean_within_group_lift": round(float(np.mean(lifts)) if lifts else 0.0, 4),
        "rule": "mean AUC>=0.65 AND within-group lift>0.03",
    }
    return report


def fetch_onnx(dest: Path, token: str | None) -> Path:
    if dest.exists() and dest.stat().st_size > 1_000_000:
        return dest
    repo = os.environ.get("GH_REPO", "anaypurohit0907/StyleMe.ai")
    hdr = {"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json"} if token else {}
    meta = json.load(urllib.request.urlopen(urllib.request.Request(f"https://api.github.com/repos/{repo}/releases/tags/vision-v2", headers=hdr)))
    asset = next(a for a in meta["assets"] if a["name"] == "styleme_vision_v2.zip")
    req = urllib.request.Request(asset["url"], headers={**hdr, "Accept": "application/octet-stream"})
    data = urllib.request.urlopen(req).read()
    zf = zipfile.ZipFile(io.BytesIO(data))
    member = next(n for n in zf.namelist() if n.endswith("mobileclip_s1_image.onnx"))
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(zf.read(member))
    log(f"onnx fetched: {dest} ({dest.stat().st_size/1e6:.1f} MB) from {member}")
    return dest


def upload_artifact(blob: str) -> None:
    token = os.environ.get("GH_TOKEN")
    repo = os.environ.get("GH_REPO", "anaypurohit0907/StyleMe.ai")
    if not token:
        log("no GH_TOKEN — artifact not uploaded")
        return
    url = f"https://api.github.com/repos/{repo}/contents/ml/artifacts/register_baseline_check.json"
    hdr = {"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json"}
    payload = {"message": "ml: T-160 register baseline check (ONNX vs torch parity + preprocessing)", "content": base64.b64encode(blob.encode()).decode()}
    try:
        meta = json.load(urllib.request.urlopen(urllib.request.Request(url, headers=hdr)))
        payload["sha"] = meta["sha"]
    except urllib.error.HTTPError as e:
        if e.code != 404:
            log(f"artifact base read failed {e.code}")
            return
    for attempt in (1, 2):
        req = urllib.request.Request(url, data=json.dumps(payload).encode(), headers={**hdr, "Content-Type": "application/json"}, method="PUT")
        try:
            json.load(urllib.request.urlopen(req))
            log("artifact uploaded")
            return
        except urllib.error.HTTPError as e:
            if e.code == 409 and attempt == 1:
                try:
                    payload["sha"] = json.load(urllib.request.urlopen(urllib.request.Request(url, headers=hdr)))["sha"]
                    continue
                except Exception:
                    pass
            log(f"artifact upload failed {e.code}: {e.read()[:200]!r}")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--tar", default="/content/t113_fpi_register.tar")
    ap.add_argument("--onnx", default="/content/mobileclip_s1_image.onnx")
    ap.add_argument("--out", default="/content/register_baseline_check.json")
    ap.add_argument("--work", default="/content/fpi_reg_check")
    ap.add_argument("--limit-outfits", type=int, default=0)
    ap.add_argument("--sample-per-class", type=int, default=int(os.environ.get("SAMPLE_PER_CLASS", "0")), help="quick parity check: cap outfits per register class (incl __none__)")
    args, _ = ap.parse_known_args()
    t0 = time.time()
    work = Path(args.work)
    work.mkdir(parents=True, exist_ok=True)
    if not (work / "labels.jsonl").exists():
        with tarfile.open(args.tar) as t:
            t.extractall(work, filter="data")
    rows = [json.loads(line) for line in (work / "labels.jsonl").read_text().splitlines() if line]
    if args.sample_per_class:
        from collections import defaultdict
        by: dict[str, list[dict]] = defaultdict(list)
        for r in rows:
            by[r.get("register") or "__none__"].append(r)
        rows = [r for k in sorted(by) for r in by[k][: args.sample_per_class]]
    if args.limit_outfits:
        rows = rows[: args.limit_outfits]
    log(f"labels: {len(rows)} outfits, {sum(len(o['crops']) for o in rows)} crops")

    subprocess.run([sys.executable, "-m", "pip", "install", "-q", "open-clip-torch", "scikit-learn", "onnx", "onnxruntime", "pillow"], check=True)
    import torch
    import open_clip
    import onnxruntime as ort

    device = "cuda" if torch.cuda.is_available() else "cpu"
    model, _, preprocess = open_clip.create_model_and_transforms("MobileCLIP-S1", pretrained="datacompdr")
    model.eval().to(device)
    log(f"torch model loaded on {device}; preprocess={preprocess}")

    token = os.environ.get("GH_TOKEN")
    onnx_path = fetch_onnx(Path(args.onnx), token)
    sess = ort.InferenceSession(str(onnx_path), providers=["CUDAExecutionProvider", "CPUExecutionProvider"])
    in_name = sess.get_inputs()[0].name

    # Load all crop images once (RGB) to avoid repeated decode across paths.
    def load_img(p: Path) -> Image.Image:
        return Image.open(p).convert("RGB")

    def openclip_batch(imgs: list[Image.Image]):
        return torch.stack([preprocess(im) for im in imgs]).to(device)

    def imagenet_batch(imgs: list[Image.Image]) -> np.ndarray:
        out = []
        for im in imgs:
            a = np.asarray(im.resize((SIZE, SIZE), Image.BILINEAR), dtype=np.float32) / 255.0
            a = (a - IMAGENET_MEAN) / IMAGENET_STD
            out.append(a.transpose(2, 0, 1))
        return np.stack(out).astype(np.float32)

    def embed_outfits(mode: str):
        feats, ys, groups = [], [], []
        n_skip = 0
        with torch.no_grad():
            for oi, o in enumerate(rows):
                imgs = []
                for c in o["crops"]:
                    p = work / "crops" / c
                    if p.exists():
                        try:
                            imgs.append(load_img(p))
                        except Exception:
                            n_skip += 1
                    else:
                        n_skip += 1
                if not imgs:
                    continue
                vecs = []
                for b0 in range(0, len(imgs), 32):
                    chunk = imgs[b0 : b0 + 32]
                    if mode == "torch_openclip":
                        x = openclip_batch(chunk)
                        v = model.visual(x).float().cpu().numpy()
                    elif mode == "onnx_openclip":
                        x = openclip_batch(chunk).cpu().numpy().astype(np.float32)
                        v = sess.run(None, {in_name: x})[0]
                    elif mode == "onnx_imagenet":
                        x = imagenet_batch(chunk)
                        v = sess.run(None, {in_name: x})[0]
                    else:
                        raise ValueError(mode)
                    v = v / (np.linalg.norm(v, axis=1, keepdims=True) + 1e-9)
                    vecs.append(v)
                v = np.concatenate(vecs, axis=0).mean(axis=0)
                feats.append(v / (np.linalg.norm(v) + 1e-9))
                ys.append(o["register"] or "__none__")
                groups.append("|".join(o.get("slots") or []) or "other")
                if (oi + 1) % 500 == 0:
                    log(f"[{mode}] outfits {oi+1}/{len(rows)} skip={n_skip} elapsed={time.time()-t0:.0f}s")
        return np.stack(feats), np.array(ys), np.array(groups)

    classes = sorted({(o["register"] or "__none__") for o in rows} - {"__none__"})
    # Keep only classes with >= MIN_PER_CLASS + __none__ (T-113 m-mask equivalent).
    y_preview = np.array([o["register"] or "__none__" for o in rows])
    kept = [c for c in classes if int((y_preview == c).sum()) >= MIN_PER_CLASS]
    log(f"classes kept (>= {MIN_PER_CLASS}): {kept}")

    results = {}
    embeddings = {}
    for mode in ("torch_openclip", "onnx_openclip", "onnx_imagenet"):
        X, y, g = embed_outfits(mode)
        embeddings[mode] = X
        m = np.isin(y, kept + ["__none__"])
        results[mode] = probe_battery(mode, kept, X[m], y[m], g[m])
        results[mode]["n_outfits"] = int(len(y))
        results[mode]["n_scored"] = int(m.sum())
        results[mode]["gate"]["verdict"] = "GO" if (results[mode]["gate"]["mean_auc_overall"] >= 0.65 and results[mode]["gate"]["mean_within_group_lift"] > 0.03) else "NO-GO"

    def mean_cos(a: str, b: str) -> float:
        return round(float(np.mean(np.sum(embeddings[a] * embeddings[b], axis=1))), 6)

    parity = {
        "torch_openclip_vs_onnx_openclip": mean_cos("torch_openclip", "onnx_openclip"),
        "torch_openclip_vs_onnx_imagenet": mean_cos("torch_openclip", "onnx_imagenet"),
        "onnx_openclip_vs_onnx_imagenet": mean_cos("onnx_openclip", "onnx_imagenet"),
    }
    result = {
        "task": "T-160 register baseline check — ONNX vs torch parity + preprocessing",
        "pack": "T-113 fpi_register tar labels (3650 outfits / 16275 crops)" + (f" [SUBSET sample_per_class={args.sample_per_class}]" if args.sample_per_class else ""),
        "paths": {
            "torch_openclip": "open_clip MobileCLIP-S1 torch + preprocess (CLIP mean/std, Resize/CenterCrop/BICUBIC)",
            "onnx_openclip": "ONNX mobileclip_s1_image.onnx fed open_clip preprocess tensor (notebook-01 parity input)",
            "onnx_imagenet": "ONNX fed T-113/mobile preprocessing (ImageNet mean/std, stretch-resize 256 BILINEAR)",
        },
        "parity_mean_outfit_cosine": parity,
        "batteries": results,
        "elapsed_s": round(time.time() - t0, 1),
    }
    blob = json.dumps(result, indent=1)
    Path(args.out).write_text(blob)
    log(blob)
    upload_artifact(blob)
    log("EVAL_B64:" + base64.b64encode(blob.encode()).decode())


if __name__ == "__main__":
    main()
