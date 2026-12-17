#!/usr/bin/env python3
"""T-095 one-shot: train pair-coherence head + export ONNX + emit base64.

Everything prints to stdout so a `colab run` log captures the artifacts
even if the session dies: the logistic (1536->1) ONNX is ~6 KB.
"""
import os
import subprocess
import sys

os.environ.setdefault("STYLEME_ROOT", "/content/StyleMe")
ROOT = os.environ.get("STYLEME_ROOT")
DF2 = os.path.join(ROOT, "raw", "deepfashion2")
ART = os.path.join(ROOT, "artifacts")
os.makedirs(ART, exist_ok=True)

subprocess.run(["pip", "install", "-q", "open-clip-torch", "scikit-learn", "pandas",
                "pyarrow", "kaggle", "onnxscript"], check=True)

import ast
import base64
import io
import json
import random
import zipfile
import shutil

import numpy as np
import pandas as pd

SEED = 0
MAX_POSITIVE_PAIRS = 60_000
MAX_NEGATIVE_PAIRS = 60_000

CAT2SLOT = {1: "top", 2: "top", 5: "top", 6: "top",
            3: "outerwear", 4: "outerwear",
            7: "bottom", 8: "bottom", 9: "bottom",
            10: "dress", 11: "dress", 12: "dress", 13: "dress"}


def ensure_data():
    if os.path.exists(os.path.join(DF2, "validation.csv")) and os.path.isdir(os.path.join(DF2, "images")):
        return
    os.makedirs(DF2, exist_ok=True)
    dest = os.path.join(DF2, "_dl")
    os.makedirs(dest, exist_ok=True)
    subprocess.run(["kaggle", "datasets", "download", "-d", "jami145/deepfashion2", "-p", dest], check=True)
    zips = [f for f in os.listdir(dest) if f.endswith(".zip")]
    assert zips, "no dataset zip"
    zpath = os.path.join(dest, zips[0])
    print("zip:", zpath, f"{os.path.getsize(zpath)/1e9:.1f} GB", flush=True)
    os.makedirs(os.path.join(DF2, "images"), exist_ok=True)
    n_img = 0
    with zipfile.ZipFile(zpath) as zf:
        for name in zf.namelist():
            if name.endswith("input/validation.csv"):
                with zf.open(name) as s, open(os.path.join(DF2, "validation.csv"), "wb") as d:
                    d.write(s.read())
            elif "/resized/validation/" in name and name.lower().endswith((".jpg", ".jpeg", ".png")):
                with zf.open(name) as s, open(os.path.join(DF2, "images", os.path.basename(name)), "wb") as d:
                    shutil.copyfileobj(s, d)
                n_img += 1
    print(f"extracted {n_img} val images + validation.csv", flush=True)
    shutil.rmtree(dest, ignore_errors=True)


def load_pairs(csv):
    csv["slot"] = csv["category_id"].map(CAT2SLOT)
    csv = csv.dropna(subset=["slot"])
    csv["key"] = csv["path"].astype(str) + "#" + csv.index.astype(str)
    positives = []
    for _, photo in csv.groupby("path"):
        keys = photo["key"].tolist()
        slots = photo["slot"].tolist()
        for i in range(len(keys)):
            for j in range(i + 1, len(keys)):
                if slots[i] != slots[j]:
                    positives.append((keys[i], keys[j]))
    rng = random.Random(SEED)
    rng.shuffle(positives)
    positives = positives[:MAX_POSITIVE_PAIRS]
    by_index = csv.set_index("key")
    negatives = []
    seen = set()
    keys = csv["key"].tolist()
    while len(negatives) < min(MAX_NEGATIVE_PAIRS, len(positives)):
        a, b = rng.sample(keys, 2)
        ka, kb = str(a), str(b)
        if ka.split("#")[0] == kb.split("#")[0] or (ka, kb) in seen:
            continue
        seen.add((ka, kb))
        if by_index.at[ka, "slot"] != by_index.at[kb, "slot"]:
            negatives.append((ka, kb))
    return positives, negatives, csv


def embed(csv, keys):
    cache = os.path.join(ART, "t080_df2_garment_embeddings.npz")
    if os.path.exists(cache):
        z = np.load(cache, allow_pickle=True)
        return {str(k): v for k, v in zip(z["keys"], z["emb"])}
    import torch
    from PIL import Image
    from torchvision import transforms
    import open_clip
    model, _, preprocess = open_clip.create_model_and_transforms("MobileCLIP-S1", pretrained="datacompdr")
    model.eval().cuda()
    rows = {r.path + "#" + str(r.Index): r for r in csv.itertuples(index=True)}
    out = {}
    bk, bi = [], []

    def flush():
        if not bi:
            return
        tens = torch.stack(bi).cuda()
        with torch.no_grad():
            e = model.encode_image(tens).float()
            e = (e / e.norm(dim=-1, keepdim=True)).cpu().numpy()
        for k, v in zip(bk, e):
            out[k] = v
        bk.clear(); bi.clear()

    for k in keys:
        row = rows[k]
        p = os.path.join(DF2, "images", os.path.basename(row.path))
        if not os.path.exists(p):
            continue
        im = Image.open(p).convert("RGB")
        bb = row.b_box
        if isinstance(bb, str):
            bb = ast.literal_eval(bb)
        x1, y1, x2, y2 = [float(v) for v in bb]
        im = im.crop((max(0, x1), max(0, y1), x2, y2)).resize((256, 256))
        bk.append(k); bi.append(preprocess(im))
        if len(bi) >= 64:
            flush()
    flush()
    np.savez_compressed(cache, keys=list(out.keys()), emb=np.stack(list(out.values())))
    return out


def pair_features(e1, e2):
    return np.concatenate([e1, e2, np.abs(e1 - e2)]).astype(np.float32)


def main():
    from sklearn.linear_model import LogisticRegression
    from sklearn.metrics import roc_auc_score
    random.seed(SEED); np.random.seed(SEED)
    ensure_data()
    csv = pd.read_csv(os.path.join(DF2, "validation.csv"))
    positives, negatives, csv2 = load_pairs(csv)
    print(f"pairs: {len(positives)} positive / {len(negatives)} negative", flush=True)
    keys = sorted({k for pair in positives + negatives for k in pair})
    emb = embed(csv2, keys)
    print("embedded", len(emb), flush=True)
    pos = [(a, b) for a, b in positives if a in emb and b in emb]
    neg = [(a, b) for a, b in negatives if a in emb and b in emb]
    allkeys = sorted({k for pair in pos + neg for k in pair})

    def rows(pairs):
        return np.stack([pair_features(emb[a], emb[b]) for a, b in pairs])

    photos = sorted({k.split("#")[0] for k in allkeys})
    rng = random.Random(SEED)
    rng.shuffle(photos)
    cut = int(len(photos) * 0.8)
    tr_set, va_set = set(photos[:cut]), set(photos[cut:])

    def side(pairs, want):
        return [(a, b) for a, b in pairs if a.split("#")[0] in want and b.split("#")[0] in want]

    tr_p, va_p = side(pos, tr_set), side(pos, va_set)
    tr_n, va_n = side(neg, tr_set), side(neg, va_set)
    Xtr = np.concatenate([rows(tr_p), rows(tr_n)])
    ytr = np.concatenate([np.ones(len(tr_p)), np.zeros(len(tr_n))])
    Xva = np.concatenate([rows(va_p), rows(va_n)])
    yva = np.concatenate([np.ones(len(va_p)), np.zeros(len(va_n))])
    print(f"train {len(ytr)} / val {len(yva)}", flush=True)

    lr = LogisticRegression(max_iter=2000, C=1.0).fit(Xtr, ytr)
    auc = float(roc_auc_score(yva, lr.predict_proba(Xva)[:, 1]))
    print(f"logistic AUC {auc:.3f}", flush=True)

    w = lr.coef_.reshape(-1)
    b = float(lr.intercept_[0])
    assert w.shape[0] == 1536, w.shape

    import torch

    class PairHead(torch.nn.Module):
        def __init__(self, w, b):
            super().__init__()
            self.linear = torch.nn.Linear(w.shape[0], 1)
            with torch.no_grad():
                self.linear.weight.copy_(torch.tensor(w.reshape(1, -1), dtype=torch.float32))
                self.linear.bias.copy_(torch.tensor([b], dtype=torch.float32))

        def forward(self, x):
            return self.linear(x)

    head = PairHead(w, b)
    head.eval()
    import torch.onnx
    buf = io.BytesIO()
    torch.onnx.export(head, torch.randn(1, 1536), buf, opset_version=17,
                      input_names=["pair_features"], output_names=["logit"])
    onnx_bytes = buf.getvalue()
    with open(os.path.join(ART, "pair_coherence_head.onnx"), "wb") as f:
        f.write(onnx_bytes)

    meta = {
        "task": "T-095",
        "input": [1, 1536],
        "features": "concat(e1,e2,|e1-e2|) of frozen MobileCLIP-S1 512-d garment embeddings",
        "heldout_auc": auc,
        "n_train": int(len(ytr)), "n_val": int(len(yva)),
        "seed": SEED, "source": "DeepFashion2 val co-worn pairs",
    }
    open(os.path.join(ART, "pair_coherence_head.json"), "w").write(json.dumps(meta, indent=1))
    print("ONNX bytes:", len(onnx_bytes), flush=True)
    print("===ONNX_BASE64_BEGIN===")
    print(base64.b64encode(onnx_bytes).decode())
    print("===ONNX_BASE64_END===")
    print("===META_JSON===")
    print(json.dumps(meta))
    print("===DONE===", flush=True)


if __name__ == "__main__":
    main()
