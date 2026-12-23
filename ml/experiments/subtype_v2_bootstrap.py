#!/usr/bin/env python3
"""T-162 — subtype v2 SELF-BOOTSTRAPPING Colab trainer (no local uploads).

Streams all three label arms ON THE VM (Wren fabric_probe pattern), trains
MobileNetV3-Small, evals, exports ONNX + meta JSON, prints EVAL_B64.

Arms:
  A. Marqo/polyvore HF stream  — my keyword join maps 1:1 onto title/text
     (ordered specificity matching, dress-collision lookaheads — identical
     semantics to subtype_v2_train.py's join).
  B. detection-datasets/fashionpedia HF stream — 33 fine-cat GT, bbox crops,
     class map for the coarse-equals-fine classes (dress/trousers/skirt/
     shorts/jacket/coat).
  C. FPI via Kaggle `paramaggarwal/fashion-product-images-small` (creds in
     KAGGLE_USERNAME/KAGGLE_KEY; load-bearing for t-shirt/button-down/kurta/
     shoe classes) — styles.csv subCategory/articleType paths.

Dispatch (Colab T4, when a slot frees — 3 sessions were active at 17:15):
  colab run --gpu T4 --session marlow-t162-subtype-v2 \\
    --env KAGGLE_USERNAME=... --env KAGGLE_KEY=... --timeout 14400 \\
    ml/experiments/subtype_v2_bootstrap.py

Selftest (structure only, no network): --selftest runs the label logic on
synthetic manifests. Output contract: `EVAL_B64:<base64 json>` line on stdout
so a dead session still yields the artifact.
"""
from __future__ import annotations

import argparse
import base64
import collections
import io
import json
import os
import random
import re
import sys

IMG = 224
MIN_TRAIN = 500
MIN_EVAL = 100
PARENT_FALLBACK = 0.40
EPOCHS = 18
BATCH = 64
CAP_PER_CLASS = 6000  # balance: t-shirt's 36k pool must not swamp kurta's 1.8k

# Same taxonomy/parents as subtype_v2_train.py (single source of truth).
CLASSES: dict[str, tuple[str, dict[str, str]]] = {
    "t-shirt": ("t-shirt", {"fpi": r"/Tshirts$"}),
    "button-down shirt": ("button-down shirt", {"fpi": r"/Shirts$"}),
    "sweater": ("sweater", {"fp_sub": "sweater"}),
    "kurta": ("t-shirt", {"fpi": r"/Kurtas$"}),
    "dress": ("dress", {"fp_cat": "dress"}),
    "trousers": ("trousers", {"fp_cat": "pants"}),
    "skirt": ("skirt", {"fp_cat": "skirt"}),
    "shorts": ("shorts", {"fp_cat": "shorts"}),
    "jacket": ("outerwear", {"fp_cat": "jacket"}),
    "coat": ("outerwear", {"fp_cat": "coat"}),
    "sneaker": ("shoes", {"fpi": r"/Sports Shoes$"}),
    "casual shoe": ("shoes", {"fpi": r"/Casual Shoes$"}),
    "heel": ("shoes", {"fpi": r"/Heels$"}),
    "sandal": ("shoes", {"fpi": r"/Sandal/|/Flip Flops/"}),
    "blouse": ("button-down shirt", {}),
    "jeans": ("trousers", {}),
    "boot": ("shoes", {}),

    "tank top": ("tank top", {}),
    "hoodie": ("sweater", {}),
    "turtleneck": ("sweater", {}),
    "blazer": ("outerwear", {}),
    "leggings": ("trousers", {}),
    "wedge": ("shoes", {}),
    "bomber": ("outerwear", {}),
    "trench": ("outerwear", {}),
}

SLOT_BY_PARENT = {
    "t-shirt": "top", "button-down shirt": "top", "sweater": "top", "tank top": "top",
    "trousers": "bottom", "shorts": "bottom", "skirt": "bottom",
    "dress": "dress", "shoes": "shoes", "outerwear": "outerwear",
}

STORE_AS = {
    "sneaker": "sneakers", "heel": "heels", "boot": "boots", "sandal": "sandals",
    "casual shoe": "casual shoes", "midi/maxi dress": "dress",
}

# Arm-A ordered keyword match (identical to subtype_v2_train.py).
POLY_ORDERED: list[tuple[str, str]] = [
    ("tank top", r"tank top(?! dress)"),
    ("t-shirt", r"t[- ]?shirt(?! dress)"),
    ("button-down shirt", r"button[- ]down|oxford shirt"),
    ("blouse", r"blouse(?! dress)"),
    ("turtleneck", r"turtleneck(?! dress)"),
    ("hoodie", r"hoodie"),
    ("sweater", r"cardigan(?! dress)"),  # T-162 merge: cardigan keyword items train as sweater
    ("blazer", r"blazer(?! dress)"),
    ("sweater", r"sweater(?! dress)"),
    ("trench", r"trench"),
    ("bomber", r"bomber"),
    ("jacket", r"jacket"),
    ("dress", r"dress"),
    ("jeans", r"jeans"),
    ("leggings", r"leggings"),
    ("skirt", r"skirt"),
    ("shorts", r"denim shorts|bermuda|\bshorts\b"),
    ("sneaker", r"sneakers|trainers"),
    ("heel", r"stilettos?|slingback|heels?\b"),
    ("wedge", r"wedges?\b"),
    ("boot", r"ankle boot|knee boot|chelsea boot|boots?\b"),
    ("sandal", r"sandals?|slides?|flip[- ]?flops?|espadrilles?"),
    ("casual shoe", r"loafers?|oxfords?|ballet flats?|boat shoe"),
]

FPI_PATH_CLASS = [
    (r"/Tshirts$", "t-shirt"),
    (r"/Shirts$", "button-down shirt"),
    (r"/Kurtas$", "kurta"),
    (r"/Sports Shoes$", "sneaker"),
    (r"/Casual Shoes$", "casual shoe"),
    (r"/Heels$", "heel"),
    (r"/Sandal/", "sandal"),
    (r"/Flip Flops/", "sandal"),
]

FP_CAT_CLASS = {
    # Fashionpedia ClassLabel ints (dataset_infos.json order — verified):
    # 0 shirt,blouse / 2 sweater / 3 cardigan / 4 jacket / 6 pants /
    # 7 shorts / 8 skirt / 9 coat / 10 dress. Categories 13-26 are
    # garment/accessory classes (glasses/hat/shoe/bag/umbrella); part
    # annotations start at 27 (hood/collar/lapel/pocket — Yves's 87%-parts
    # gotcha); the
    # mixed "top,t-shirt,sweatshirt" pool (1) stays OUT to avoid label noise.
    0: "blouse",
    2: "sweater",
    3: "sweater",  # T-162 ship call (Onyx 14:05): cardigan merges into parent — labeled merge
    4: "jacket",
    6: "trousers",
    7: "shorts",
    8: "skirt",
    9: "coat",
    10: "dress",
}


def poly_label(text: str) -> str | None:
    for cls, kw in POLY_ORDERED:
        if re.search(kw, text):
            return cls
    return None


def pip_install() -> None:
    import subprocess
    import sys

    pkgs = ["-q", "datasets", "kagglehub", "onnx", "onnxscript", "onnxruntime", "pillow", "scikit-learn", "pyarrow", "huggingface_hub"]
    print("pip " + " ".join(pkgs), flush=True)
    subprocess.run([sys.executable, "-m", "pip", "install", *pkgs], check=True)


def _stream_parquet_rows(repo: str, shards: int, want_rows: int, files: list[str] | None = None):
    import pyarrow.parquet as pq
    from huggingface_hub import hf_hub_download, list_repo_files

    names = files
    if names is None:
        names = [f"data/data-{s:05d}-of-{shards:05d}.parquet" for s in range(shards)]
    n = 0
    for fname in names:
        try:
            path = hf_hub_download(repo_id=repo, repo_type="dataset", filename=fname)
        except Exception as e:  # noqa: BLE001
            print(f"  ({fname} fetch failed: {str(e)[:80]})", flush=True)
            continue
        pf = pq.ParquetFile(path)
        for batch in pf.iter_batches(batch_size=64):
            cols = {name: batch.column(name).to_pylist() for name in batch.schema.names}
            for i in range(batch.num_rows):
                yield i + n, {name: vals[i] for name, vals in cols.items()}
            n += batch.num_rows
            if n >= want_rows:
                return


CROPS_DIR = "/content/crops"
_crop_n = 0


def _save_crop(im, cls: str) -> str:
    """Dispatch #8 lesson: decoded images in RAM OOM a 13GB VM at the caps —
    crops stream to disk as JPEGs (the flywheel pattern); by_class holds PATHS."""
    global _crop_n
    d = os.path.join(CROPS_DIR, cls)
    os.makedirs(d, exist_ok=True)
    p = os.path.join(d, f"{_crop_n:07d}.jpg")
    im.save(p, "JPEG", quality=90)
    _crop_n += 1
    return p


def arm_polyvore(by_class: dict[str, list], cap: int = CAP_PER_CLASS) -> int:
    """Arm A — Marqo/polyvore via direct parquet shards (text + image cols)."""
    from PIL import Image

    counts: collections.Counter = collections.Counter()
    for _, row in _stream_parquet_rows("Marqo/polyvore", shards=6, want_rows=400_000):
        text = " ".join(filter(None, [str(row.get(k) or "") for k in ("title", "text")])).lower()
        lab = poly_label(text)
        if not lab or lab not in CLASSES or counts[lab] >= cap:
            continue
        raw = row.get("image")
        if isinstance(raw, dict):
            raw = raw.get("bytes")  # polyvore parquet: {bytes, path} struct (dispatch #9 schema fix)
        if raw is None:
            continue
        try:
            im = Image.open(io.BytesIO(raw)).convert("RGB") if isinstance(raw, (bytes, bytearray)) else raw.convert("RGB")
        except Exception:
            continue
        by_class[lab].append(_save_crop(im, lab))
        counts[lab] += 1
        del im
    print(f"arm A (polyvore): {dict(counts.most_common())}", flush=True)
    return sum(counts.values())


def arm_fashionpedia(by_class: dict[str, list], cap: int = CAP_PER_CLASS) -> int:
    """Arm B — detection-datasets/fashionpedia via direct parquet shards
    (hashed filenames), bbox crops. Schema verified on the val shard:
    objects.category = ClassLabel INTS (dataset_infos.json order),
    objects.bbox = [x1, y1, x2, y2] corners, image = {bytes, path} struct."""
    from huggingface_hub import list_repo_files
    from PIL import Image

    files = sorted(
        f for f in list_repo_files("detection-datasets/fashionpedia", repo_type="dataset")
        if f.startswith("data/train-") and f.endswith(".parquet")
    )
    counts: collections.Counter = collections.Counter()
    for _, row in _stream_parquet_rows("detection-datasets/fashionpedia", shards=7, want_rows=60_000, files=files):
        img_struct = row.get("image")
        raw = img_struct.get("bytes") if isinstance(img_struct, dict) else img_struct
        if not raw:
            continue
        try:
            img = Image.open(io.BytesIO(raw)).convert("RGB")
        except Exception:
            continue
        objs = row.get("objects") or {}
        cats = objs.get("category") or [] if isinstance(objs, dict) else []
        bboxes = objs.get("bbox") or [] if isinstance(objs, dict) else []
        for bi, cat in enumerate(cats):
            cls = FP_CAT_CLASS.get(int(cat))
            if not cls or counts[cls] >= cap or bi >= len(bboxes):
                continue
            x1, y1, x2, y2 = [float(v) for v in bboxes[bi]]
            if x2 - x1 < 24 or y2 - y1 < 24:
                continue
            crop = img.crop((x1, y1, x2, y2))
            if crop.width < 24 or crop.height < 24:
                continue
            by_class[cls].append(_save_crop(crop, cls))
            counts[cls] += 1
            del crop
    print(f"arm B (fashionpedia): {dict(counts.most_common())}", flush=True)
    return sum(counts.values())


def arm_fpi(by_class: dict[str, list], cap: int = CAP_PER_CLASS) -> int:
    import csv

    import kagglehub
    from PIL import Image

    # Repo-established auth: kaggle.json lives on Drive (uploaded once —
    # see ml/scripts/download_data.py setup_kaggle_auth). kagglehub honors
    # KAGGLE_CONFIG_DIR; env KAGGLE_USERNAME/KAGGLE_KEY also work.
    for cand in ("/content/drive/MyDrive/StyleMe",):
        if os.path.exists(os.path.join(cand, "kaggle.json")):
            os.environ.setdefault("KAGGLE_CONFIG_DIR", cand)
            break
    path = kagglehub.dataset_download("paramaggarwal/fashion-product-images-small")
    base = None
    for cand in (path, os.path.join(path, "fashion-product-images-small")):
        if os.path.exists(os.path.join(cand, "styles.csv")):
            base = cand
            break
    if base is None:
        print("arm C (FPI): styles.csv not found after kagglehub download — skipping", flush=True)
        return 0
    counts: collections.Counter = collections.Counter()
    with open(os.path.join(base, "styles.csv"), newline="", encoding="utf-8", errors="ignore") as fh:
        for row in csv.DictReader(fh):
            master = row.get("masterCategory", "")
            sub = row.get("subCategory", "")
            art = row.get("articleType", "")
            pathcat = f"{master}/{sub}/{art}"
            lab = next((c for pat, c in FPI_PATH_CLASS if re.search(pat, pathcat)), None)
            if row.get("subCategory") == "Topwear" and row.get("articleType") == "Tshirts":
                lab = "t-shirt"
            if not lab or counts[lab] >= cap:
                continue
            rel = row.get("image", "")
            p = os.path.join(base, "images", f"{rel}.jpg")
            if not os.path.exists(p):
                continue
            try:
                im = Image.open(p).convert("RGB")
            except Exception:
                continue
            by_class[lab].append(_save_crop(im, lab))
            counts[lab] += 1
            del im
    print(f"arm C (FPI): {dict(counts.most_common())}", flush=True)
    return sum(counts.values())


def main() -> None:
    # Exec-channel safe: `colab exec` runs this in the IPython kernel where
    # sys.argv carries kernel flags — argparse would exit(2). Detect and skip.
    if "IPython" in sys.modules:
        args = argparse.Namespace(selftest=False)
    else:
        ap = argparse.ArgumentParser()
        ap.add_argument("--selftest", action="store_true")
        args = ap.parse_args()

    if args.selftest:
        assert poly_label("t-shirt dress") == "dress"
        assert poly_label("black t-shirt") == "t-shirt"
        assert poly_label("chelsea boot") == "boot"
        assert poly_label("sweater dress") == "dress"
        assert STORE_AS["sneaker"] == "sneakers"
        print("SELFTEST PASS")
        return

    pip_install()
    try:
        import onnxscript  # noqa: F401 — torch's export wrapper wants it even on the legacy path
    except ImportError:
        import subprocess, sys as _sys
        subprocess.run([_sys.executable, "-m", "pip", "install", "-q", "onnxscript"], check=False)
        import onnxscript  # noqa: F401

    import numpy as np
    import onnx
    import onnxruntime as ort
    import torch
    import torch.nn as nn
    from PIL import Image
    from torchvision import models

    by_class: dict[str, list] = collections.defaultdict(list)
    # Resume path: the disk-crops architecture makes the run idempotent — if
    # a prior exec banked crops on this --keep'd session, reuse them and skip
    # the streaming entirely (retrain in minutes, not hours).
    if os.path.isdir(CROPS_DIR):
        for cls in os.listdir(CROPS_DIR):
            d = os.path.join(CROPS_DIR, cls)
            if os.path.isdir(d):
                by_class[cls] = [os.path.join(d, f) for f in os.listdir(d)]
    if sum(len(v) for v in by_class.values()) < 1000:
        by_class = collections.defaultdict(list)
        # Order matters (dispatch #6 lesson): bank the proven stream first.
        arm_fashionpedia(by_class)
        arm_polyvore(by_class)
    if os.environ.get("KAGGLE_USERNAME") and os.environ.get("KAGGLE_KEY"):
        arm_fpi(by_class)
    else:
        # Fresh colab-run VMs have no Drive mount; try it non-interactively —
        # if the CLI's OAuth carries, arm C runs; else skip gracefully.
        try:
            from google.colab import drive  # type: ignore

            drive.mount("/content/drive", timeout_ms=8000)
        except Exception as e:  # noqa: BLE001
            print(f"(drive mount unavailable: {e})", flush=True)
        if os.path.exists("/content/drive/MyDrive/StyleMe/kaggle.json") or (
            os.environ.get("KAGGLE_USERNAME") and os.environ.get("KAGGLE_KEY")
        ):
            arm_fpi(by_class)
        else:
            print("arm C (FPI): no Kaggle auth on VM — skipping; t-shirt/kurta/casual-shoe will be thin; arms A+B still cover ~13 classes", flush=True)

    kept = {c: v for c, v in by_class.items() if len(v) >= MIN_EVAL}
    labels = sorted(c for c in kept if len(kept[c]) >= MIN_TRAIN)
    under = {c: len(v) for c, v in kept.items() if len(v) < MIN_TRAIN}
    print(f"classes over floor: {len(labels)} {labels}; eval-only: {under}", flush=True)
    idx = {c: i for i, c in enumerate(labels)}
    rng = random.Random(162)

    mean = np.array([0.485, 0.456, 0.406], dtype=np.float32).reshape(3, 1, 1)
    std = np.array([0.229, 0.224, 0.225], dtype=np.float32).reshape(3, 1, 1)

    def tensor(path: str) -> np.ndarray:
        with Image.open(path) as im:
            im = im.convert("RGB").resize((IMG, IMG), Image.BILINEAR)
            a = np.asarray(im, dtype=np.float32) / 255.0
        return (a.transpose(2, 0, 1) - mean) / std

    train, val = [], []
    for c in labels:
        rows = [(path, idx[c]) for path in kept[c]]
        rng.shuffle(rows)
        cut = max(MIN_EVAL, int(len(rows) * 0.15))
        val += rows[:cut]
        train += rows[cut:]

    backbone = models.mobilenet_v3_small(weights="IMAGENET1K_V1")
    backbone.classifier[3] = nn.Linear(backbone.classifier[3].in_features, len(labels))
    dev = "cuda" if torch.cuda.is_available() else "cpu"
    model = backbone.to(dev)
    opt = torch.optim.AdamW(model.parameters(), lr=3e-4)
    sched = torch.optim.lr_scheduler.CosineAnnealingLR(opt, T_max=EPOCHS)
    crit = nn.CrossEntropyLoss(label_smoothing=0.1)

    def batches(rows):
        for i in range(0, len(rows), BATCH):
            chunk = rows[i : i + BATCH]
            if not chunk:
                continue
            x = np.stack([tensor(im) for im, _ in chunk])
            y = np.array([t for _, t in chunk], dtype=np.int64)
            yield torch.from_numpy(x).to(dev), torch.from_numpy(y).to(dev)

    for ep in range(EPOCHS):
        rng.shuffle(train)
        model.train()
        tot = seen = 0
        for xt, yt in batches(train):
            opt.zero_grad()
            loss = crit(model(xt), yt)
            loss.backward()
            opt.step()
            tot += float(loss) * len(yt)
            seen += len(yt)
        sched.step()
        print(f"epoch {ep}: loss {tot / max(1, seen):.4f}", flush=True)

    model.eval()
    correct: collections.Counter = collections.Counter()
    total: collections.Counter = collections.Counter()
    with torch.no_grad():
        for xt, yt in batches(val):
            pred = model(xt).argmax(1).cpu().numpy()
            for p, t in zip(pred, yt.cpu().numpy()):
                total[labels[int(t)]] += 1
                if int(p) == int(t):
                    correct[labels[int(t)]] += 1
    per_class = {c: correct[c] / total[c] for c in labels if total[c]}
    macro = sum(per_class.values()) / len(per_class)
    print("per_class:", json.dumps(per_class, indent=1), flush=True)
    print(f"macro={macro:.4f} min={min(per_class.values()):.3f}", flush=True)

    dummy = torch.randn(1, 3, IMG, IMG).to(dev)
    onnx_path = "/content/subtype_mobilenet_v2.onnx"
    torch.onnx.export(model, dummy, onnx_path, input_names=["pixels"], output_names=["logits"], opset_version=13)
    sess = ort.InferenceSession(onnx_path)
    ref = model(dummy).detach().cpu().numpy()
    got = sess.run(None, {"pixels": dummy.detach().cpu().numpy()})[0]
    parity = float(np.abs(ref - got).max())

    meta = {
        "labels": labels,
        "slot_by_label": {c: SLOT_BY_PARENT[CLASSES[c][0]] for c in labels},
        "parent_by_label": {c: CLASSES[c][0] for c in labels},
        "parent_fallback": PARENT_FALLBACK,
        "store_as": {c: STORE_AS.get(c, c) for c in labels},
        "acc": round(macro, 4),
        "input": [1, 3, IMG, IMG],
        "normalize": {"mean": [0.485, 0.456, 0.406], "std": [0.229, 0.224, 0.225]},
    }
    with open("/content/subtype_mobilenet_v2.json", "w") as f:
        json.dump(meta, f, indent=1)
    print(f"exported {onnx_path} parity={parity:.6f} ({'OK' if parity < 1e-3 else 'FAIL'})", flush=True)
    print("EVAL_B64:" + base64.b64encode(json.dumps(
        {"per_class": per_class, "macro": macro, "parity": parity,
         "n_train": len(train), "n_val": len(val), "meta": meta}).encode()).decode(), flush=True)


if __name__ == "__main__":
    main()
