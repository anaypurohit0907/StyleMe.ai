#!/usr/bin/env python3
"""T-160 — verify T-113 register discrepancy: ONNX-vs-torch parity + preprocessing.

Runs the exact T-113 arm-b register battery on the same T-113 labeled pack
under four embedding paths:
  A. torch open_clip MobileCLIP-S1 with `preprocess` — the ACTUAL open_clip
     MobileCLIP transform: mean=(0,0,0)/std=(1,1,1) i.e. [0,1] ToTensor,
     Resize(shortest edge 256, bilinear, antialias) + CenterCrop(256).
     (open_clip/pretrained.py::_mccfg since v2.26.1.)
  B. ONNX `mobileclip_s1_image.onnx` fed the exact path-A preprocess tensor
     (the input notebook-01 parity-tested). ONNX model input is batch-1 only.
  C. ONNX fed the current T-113/mobile preprocessing: ImageNet mean/std,
     stretch-resize 256x256 BILINEAR (onnx-tagger.ts / serve_tagger.py /
     fpi_register_probe.py).
  D. ONNX fed CLIP mean/std + bicubic resize/center-crop (the earlier
     hypothesis / pair_head_norm_check.py contract — kept as a control).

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
SIZE = 256
IMAGENET_MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
IMAGENET_STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)
CLIP_MEAN = np.array([0.48145466, 0.4578275, 0.40821073], dtype=np.float32)
CLIP_STD = np.array([0.26862954, 0.26130258, 0.27577711], dtype=np.float32)


def log(msg: str) -> None:
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)


def probe_battery(name: str, classes: list[str], X, y, group, min_per_class: int) -> dict:
    from sklearn.linear_model import LogisticRegression
    from sklearn.metrics import roc_auc_score
    from sklearn.model_selection import StratifiedKFold

    report: dict = {"n_items": int(len(y)), "min_per_class": min_per_class, "classes": {}}
    aucs, lifts = [], []
    for cls in classes:
        ybin = (y == cls).astype(int)
        n = int(ybin.sum())
        if n < min_per_class or n == len(ybin):
            continue
        if n < 5:
            continue
        probs = np.zeros(len(ybin))
        n_splits = min(5, n)
        skf = StratifiedKFold(n_splits, shuffle=True, random_state=SEED)
        for tr, te in skf.split(X, ybin):
            lr = LogisticRegression(max_iter=2000, C=1.0).fit(X[tr], ybin[tr])
            probs[te] = lr.predict_proba(X[te])[:, 1]
        auc_all = float(roc_auc_score(ybin, probs))
        ok_groups = [g for g in set(group.tolist()) if g != "other" and ((group == g) & (y == cls)).sum() >= 30]
        sub = np.isin(group, ok_groups)
        auc_grp = float(roc_auc_score(ybin[sub], probs[sub])) if sub.sum() > 60 and 0 < ybin[sub].sum() < sub.sum() else None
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
    ap.add_argument("--min-per-class", type=int, default=int(os.environ.get("MIN_PER_CLASS", "200")))
    ap.add_argument("--modes", default=os.environ.get("MODES", "torch_openclip,onnx_openclip,onnx_imagenet,onnx_clipnorm"))
    ap.add_argument("--no-upload", action="store_true", default=os.environ.get("NO_UPLOAD", "").lower() in ("1", "true", "yes"))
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
    import torchvision.transforms as T
    import torchvision.transforms.functional as TF

    device = "cuda" if torch.cuda.is_available() else "cpu"
    model, _, preprocess = open_clip.create_model_and_transforms("MobileCLIP-S1", pretrained="datacompdr")
    model.eval().to(device)
    preprocess_repr = repr(preprocess)
    log(f"torch model loaded on {device}; preprocess={preprocess_repr}")

    clip_preprocess = T.Compose([
        T.Resize(SIZE, interpolation=T.InterpolationMode.BICUBIC, antialias=True),
        T.CenterCrop(SIZE),
        T.ToTensor(),
        T.Normalize(mean=CLIP_MEAN.tolist(), std=CLIP_STD.tolist()),
    ])

    token = os.environ.get("GH_TOKEN")
    onnx_path = fetch_onnx(Path(args.onnx), token)
    sess = ort.InferenceSession(str(onnx_path), providers=["CUDAExecutionProvider", "CPUExecutionProvider"])
    in_name = sess.get_inputs()[0].name
    log(f"onnx input: {sess.get_inputs()[0].shape} name={in_name}")

    def load_img(p: Path) -> Image.Image:
        return Image.open(p).convert("RGB")

    def imagenet_tensor(im: Image.Image) -> np.ndarray:
        a = np.asarray(im.resize((SIZE, SIZE), Image.BILINEAR), dtype=np.float32) / 255.0
        a = (a - IMAGENET_MEAN) / IMAGENET_STD
        return a.transpose(2, 0, 1)

    def onnx_embed_one(x: np.ndarray) -> np.ndarray:
        # ONNX exported with batch-1 input only.
        v = sess.run(None, {in_name: x[None].astype(np.float32)})[0]
        v = np.asarray(v, dtype=np.float32).reshape(1, -1)
        return v[0]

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
                if mode in ("torch_openclip", "onnx_openclip"):
                    tens = torch.stack([preprocess(im) for im in imgs])
                    if mode == "torch_openclip":
                        v = model.visual(tens.to(device)).float().cpu().numpy()
                    else:
                        v = np.stack([onnx_embed_one(t.numpy()) for t in tens])
                elif mode == "onnx_imagenet":
                    v = np.stack([onnx_embed_one(imagenet_tensor(im)) for im in imgs])
                elif mode == "onnx_clipnorm":
                    tens = torch.stack([clip_preprocess(im) for im in imgs])
                    v = np.stack([onnx_embed_one(t.numpy()) for t in tens])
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
    y_preview = np.array([o["register"] or "__none__" for o in rows])
    min_pc = args.min_per_class
    kept = [c for c in classes if int((y_preview == c).sum()) >= min_pc]
    log(f"classes kept (>= {min_pc}): {kept}")

    modes = [m.strip() for m in args.modes.split(",") if m.strip()]
    results = {}
    embeddings = {}
    for mode in modes:
        X, y, g = embed_outfits(mode)
        embeddings[mode] = X
        if mode == "onnx_openclip" and os.environ.get("SAVE_EMB", "1") == "1":
            np.savez("/content/register_embeddings_openclip.npz", X=X, y=y, groups=g, classes=np.array(kept))
            log("saved /content/register_embeddings_openclip.npz")
        m = np.isin(y, kept + ["__none__"])
        results[mode] = probe_battery(mode, kept, X[m], y[m], g[m], min_pc)
        results[mode]["n_outfits"] = int(len(y))
        results[mode]["n_scored"] = int(m.sum())
        results[mode]["gate"]["verdict"] = "GO" if (results[mode]["gate"]["mean_auc_overall"] >= 0.65 and results[mode]["gate"]["mean_within_group_lift"] > 0.03) else "NO-GO"

    def mean_cos(a: str, b: str) -> float:
        return round(float(np.mean(np.sum(embeddings[a] * embeddings[b], axis=1))), 6)

    parity = {}
    for i, a in enumerate(modes):
        for b in modes[i + 1 :]:
            parity[f"{a}_vs_{b}"] = mean_cos(a, b)
    result = {
        "task": "T-160 register baseline check — ONNX vs torch parity + preprocessing",
        "pack": "T-113 fpi_register tar labels (3650 outfits / 16275 crops)" + (f" [SUBSET sample_per_class={args.sample_per_class}]" if args.sample_per_class else ""),
        "open_clip_preprocess": preprocess_repr,
        "paths": {
            "torch_openclip": "open_clip MobileCLIP-S1 torch + preprocess (0/1 ToTensor, bilinear shortest-edge Resize + CenterCrop 256)",
            "onnx_openclip": "ONNX mobileclip_s1_image.onnx fed the exact open_clip preprocess tensor (notebook-01 parity input), batch-1",
            "onnx_imagenet": "ONNX fed T-113/mobile preprocessing (ImageNet mean/std, stretch-resize 256 BILINEAR)",
            "onnx_clipnorm": "ONNX fed CLIP mean/std + bicubic Resize(256)+CenterCrop (earlier hypothesis control)",
        },
        "parity_mean_outfit_cosine": parity,
        "batteries": results,
        "elapsed_s": round(time.time() - t0, 1),
    }
    blob = json.dumps(result, indent=1)
    Path(args.out).write_text(blob)
    log(blob)
    if not args.no_upload:
        upload_artifact(blob)
    log("EVAL_B64:" + base64.b64encode(blob.encode()).decode())


if __name__ == "__main__":
    main()
