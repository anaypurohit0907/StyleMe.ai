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
EPOCHS = 12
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
    "cardigan": ("sweater", {}),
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
    ("cardigan", r"cardigan"),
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
    "dress": "dress", "pants": "trousers", "skirt": "skirt",
    "shorts": "shorts", "jacket": "jacket", "coat": "coat",
}


def poly_label(text: str) -> str | None:
    for cls, kw in POLY_ORDERED:
        if re.search(kw, text):
            return cls
    return None


def pip_install() -> None:
    import subprocess
    import sys

    pkgs = ["-q", "datasets", "kagglehub", "onnx", "onnxruntime", "pillow", "scikit-learn"]
    print("pip " + " ".join(pkgs), flush=True)
    subprocess.run([sys.executable, "-m", "pip", "install", *pkgs], check=True)


def arm_polyvore(by_class: dict[str, list], cap: int = CAP_PER_CLASS) -> int:
    """Arm A — HF Marqo/polyvore stream. Four dispatches froze/OOM-died at the
    streaming-metadata resolve (with and without HF_TOKEN); guard it with a
    hard timeout so the run proceeds on arms B+C instead of hanging forever.
    Polyvore-labeled classes (boot/blouse/jeans/...) join in v2.2 once the
    stream issue is root-caused (infra note in the task log)."""
    import concurrent.futures

    def _stream() -> None:
        from datasets import load_dataset
        from PIL import Image

        dd = load_dataset("Marqo/polyvore", streaming=True)
        split = next(iter(dd)) if hasattr(dd, "keys") else None
        ds = dd[split] if split else dd
        counts: collections.Counter = collections.Counter()
        n = 0
        for row in ds:
            n += 1
            if n > 400_000:
                break
            text = " ".join(filter(None, [str(row.get(k) or "") for k in ("title", "text")])).lower()
            lab = poly_label(text)
            if not lab or lab not in CLASSES or counts[lab] >= cap:
                continue
            img = row.get("image")
            if img is None:
                continue
            try:
                im = img.convert("RGB") if isinstance(img, Image.Image) else Image.open(io.BytesIO(img)).convert("RGB")
            except Exception:
                continue
            by_class[lab].append(im)
            counts[lab] += 1
        print(f"arm A (polyvore): {dict(counts.most_common())}", flush=True)

    try:
        with concurrent.futures.ThreadPoolExecutor(max_workers=1) as ex:
            fut = ex.submit(_stream)
            fut.result(timeout=600)
        return sum(len(v) for v in by_class.values())
    except concurrent.futures.TimeoutError:
        print("arm A (polyvore): metadata/stream stalled >600s — SKIPPING (arms B+C proceed; v2.2 adds these classes)", flush=True)
        return 0
    except Exception as e:  # noqa: BLE001
        print(f"arm A (polyvore) failed: {e} — skipping", flush=True)
        return 0


def arm_fashionpedia(by_class: dict[str, list], cap: int = CAP_PER_CLASS) -> int:
    from datasets import load_dataset
    from PIL import Image

    ds = load_dataset("detection-datasets/fashionpedia", split="train", streaming=True)
    names = ds.features["objects"]["category"].feature.names
    cat_to_class = {i: FP_CAT_CLASS[n] for i, n in enumerate(names) if n in FP_CAT_CLASS}
    counts: collections.Counter = collections.Counter()
    n = 0
    for ex in ds:
        n += 1
        if n > 60_000:
            break
        raw = ex["image"]
        img = raw.convert("RGB") if isinstance(raw, Image.Image) else Image.open(io.BytesIO(raw)).convert("RGB")
        objs = ex.get("objects") or {}
        for bi, cat_idx in enumerate(objs.get("category") or []):
            cls = cat_to_class.get(int(cat_idx))
            if not cls or counts[cls] >= cap:
                continue
            x, y, w, h = (objs["bbox"][bi] if isinstance(objs["bbox"][bi], list) else list(objs["bbox"][bi]))
            if w < 24 or h < 24:
                continue
            crop = img.crop((x, y, x + w, y + h))
            if crop.width < 24 or crop.height < 24:
                continue
            by_class[cls].append(crop)
            counts[cls] += 1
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
            by_class[lab].append(im)
            counts[lab] += 1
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

    import numpy as np
    import onnx
    import onnxruntime as ort
    import torch
    import torch.nn as nn
    from PIL import Image
    from torchvision import models

    by_class: dict[str, list] = collections.defaultdict(list)
    # Order matters (dispatch #6 lesson): fashionpedia's stream is the proven
    # path (Yves's orchestrator runs it daily) — bank its crops FIRST, then
    # attempt the guarded polyvore arm, then FPI. A dead arm A can never cost
    # the classes already in by_class.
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

    def tensor(im: Image.Image) -> np.ndarray:
        im = im.convert("RGB").resize((IMG, IMG), Image.BILINEAR)
        a = np.asarray(im, dtype=np.float32) / 255.0
        return (a.transpose(2, 0, 1) - mean) / std

    train, val = [], []
    for c in labels:
        rows = [(im, idx[c]) for im in kept[c]]
        rng.shuffle(rows)
        cut = max(MIN_EVAL, int(len(rows) * 0.15))
        val += rows[:cut]
        train += rows[cut:]

    backbone = models.mobilenet_v3_small(weights="IMAGENET1K_V1")
    backbone.classifier[3] = nn.Linear(backbone.classifier[3].in_features, len(labels))
    dev = "cuda" if torch.cuda.is_available() else "cpu"
    model = backbone.to(dev)
    opt = torch.optim.AdamW(model.parameters(), lr=3e-4)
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
    torch.onnx.export(model, dummy, onnx_path, input_names=["pixels"], output_names=["logits"], opset=13)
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
