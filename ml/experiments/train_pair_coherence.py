#!/usr/bin/env python3
"""T-080: supervised pair-coherence head on frozen MobileCLIP embeddings.

Data finding (2026-12-16, Wren): the task's original spec (Polyvore
positives + FITB negatives) is NOT runnable — the Kaggle annotations pack
(nguynmcch/polyvore-outfits-data) ships IDs + categories only, no images
and no URLs; polyvore.com is dead and the Maryland MD300 image set is
request-gated. Frozen image embeddings require images, so the FITB
benchmark is blocked at the data layer.

Rescope (same spirit, runnable): DeepFashion2 validation — every photo is
a real person wearing a real outfit; all garment instances annotated in
one image are co-worn. Co-occurring cross-slot pairs = positives (worn
together beats Polyvore's editorial pairings anyway); negatives = pairs
from different photos, sampled balanced. Training the head stays exactly
as specified: frozen 512-d MobileCLIP-S1 pair embeddings, logistic floor
+ shallow MLP, image-level split (no leakage), honest go/no-go.

Go criterion (T-080 acceptance): held-out AUC clearly beats random
(>=0.75) AND the score separates co-worn from random pairs robustly.
Integration (go case only) rides the T-077 oracle harness.
No-go: document numbers, close the lane — negative results honored.

Run on Colab T4 only (Anay's shared-box order); never on the laptop.
"""
from __future__ import annotations

import json
import os
import random
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(os.environ.get("STYLEME_ROOT", "/content/StyleMe"))
DF2 = Path(os.environ.get("DF2_DIR", str(ROOT / "raw" / "deepfashion2")))
ART = ROOT / "artifacts"
SEED = 0
MAX_POSITIVE_PAIRS = 60_000
MAX_NEGATIVE_PAIRS = 60_000
EMBED_CACHE = ART / "t080_df2_garment_embeddings.npz"


def ensure_env() -> None:
    """Fresh Colab VM: install deps before anything else."""
    import subprocess

    subprocess.run(
        ["pip", "install", "-q", "open-clip-torch", "scikit-learn", "pandas", "pyarrow", "kaggle"],
        check=True,
    )


def ensure_data() -> None:
    """Download the DF2 validation split from Kaggle (notebook 00's flow)."""
    import subprocess

    (DF2).mkdir(parents=True, exist_ok=True)
    if (DF2 / "validation.csv").exists() and (DF2 / "images").is_dir():
        return
    # KAGGLE_API_TOKEN (KGAT_-style access token) rides the env — do NOT
    # write it to ~/.kaggle/kaggle.json; that file expects the credential
    # JSON and its presence with invalid content breaks kaggle auth.
    dest = DF2 / "_dl"
    dest.mkdir(exist_ok=True)

    def run(cmd: list[str]) -> None:
        r = subprocess.run(cmd, capture_output=True, text=True)
        if r.returncode != 0:
            print(r.stdout[-800:], flush=True)
            print(r.stderr[-800:], flush=True)
            raise RuntimeError(f"kaggle download failed: {cmd[:4]}")

    # Notebook 00's proven flow: whole-dataset zip, extract only the val
    # members (per-file download 404s — the csv lives inside the zip).
    import zipfile
    import shutil as _shutil

    run(["kaggle", "datasets", "download", "-d", "jami145/deepfashion2", "-p", str(dest)])
    zips = [p for p in dest.iterdir() if p.suffix == ".zip"]
    assert zips, "no dataset zip downloaded"
    zpath = zips[0]
    print("zip:", zpath, f"{zpath.stat().st_size / 1e9:.1f} GB", flush=True)

    (DF2 / "images").mkdir(exist_ok=True)
    n_img = 0
    with zipfile.ZipFile(zpath) as zf:
        for name in zf.namelist():
            if name.endswith("input/validation.csv"):
                with zf.open(name) as fsrc, open(DF2 / "validation.csv", "wb") as fdst:
                    fdst.write(fsrc.read())
            elif "/resized/validation/" in name and name.lower().endswith((".jpg", ".jpeg", ".png")):
                out_name = os.path.basename(name)
                with zf.open(name) as fsrc, open(DF2 / "images" / out_name, "wb") as fdst:
                    _shutil.copyfileobj(fsrc, fdst)
                n_img += 1
    print(f"extracted {n_img} val images + validation.csv", flush=True)
    _shutil.rmtree(dest, ignore_errors=True)
    print("data ready:", DF2, flush=True)


# --- labels -------------------------------------------------------------------

# DF2 category_id -> our slot taxonomy (same mapping the ml pipeline uses).
CAT2SLOT = {
    1: "top", 2: "top", 5: "top", 6: "top",
    3: "outerwear", 4: "outerwear",
    7: "bottom", 8: "bottom", 9: "bottom",
    10: "dress", 11: "dress", 12: "dress", 13: "dress",
}


def load_pairs() -> tuple[list[tuple[str, str]], list[tuple[str, str]]]:
    """(positive, negative) pairs of (image, bbox_index) keys."""
    csv = pd.read_csv(DF2 / "validation.csv")
    csv["slot"] = csv["category_id"].map(CAT2SLOT)
    csv = csv.dropna(subset=["slot"])
    csv["key"] = csv["path"].astype(str) + "#" + csv.index.astype(str)

    # Cross-slot co-worn pairs per photo = positives.
    positives: list[tuple[str, str]] = []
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

    # Negatives: same-slot-count-preserving random pairs across photos.
    by_index = csv.set_index("key")
    negatives: list[tuple[str, str]] = []
    keys = csv["key"].tolist()
    seen: set[tuple[str, str]] = set()
    while len(negatives) < min(MAX_NEGATIVE_PAIRS, len(positives)):
        a, b = rng.sample(keys, 2)
        ka, kb = str(a), str(b)
        pa, pb = ka.split("#")[0], kb.split("#")[0]
        if pa == pb or (ka, kb) in seen:
            continue
        seen.add((ka, kb))
        if by_index.at[ka, "slot"] != by_index.at[kb, "slot"]:
            negatives.append((ka, kb))
    return positives, negatives


# --- embeddings (Colab only) ---------------------------------------------------

def embed_garments(keys: list[str]) -> dict[str, np.ndarray]:
    """MobileCLIP-S1 embeddings for each (image, row) garment crop."""
    import torch
    from PIL import Image
    from torchvision import transforms
    import open_clip

    if EMBED_CACHE.exists():
        z = np.load(EMBED_CACHE, allow_pickle=True)
        return {str(k): v for k, v in zip(z["keys"], z["emb"])}

    csv = pd.read_csv(DF2 / "validation.csv")
    rows = {r.path + "#" + str(r.Index): r for r in csv.itertuples(index=True)}

    model, _, preprocess = open_clip.create_model_and_transforms(
        "MobileCLIP-S1", pretrained="datacompdr"
    )
    model.eval().cuda()

    out: dict[str, np.ndarray] = {}
    batch_keys: list[str] = []
    batch_imgs: list = []
    import ast

    def flush():
        if not batch_imgs:
            return
        tens = torch.stack(batch_imgs).cuda()
        with torch.no_grad():
            e = model.encode_image(tens).float()
            e = (e / e.norm(dim=-1, keepdim=True)).cpu().numpy()
        for k, v in zip(batch_keys, e):
            out[k] = v
        batch_keys.clear()
        batch_imgs.clear()

    for k in keys:
        row = rows[k]
        p = DF2 / "images" / os.path.basename(row.path)
        if not p.exists():
            continue
        im = Image.open(p).convert("RGB")
        bb = ast.literal_eval(row.b_box) if isinstance(row.b_box, str) else row.b_box
        x1, y1, x2, y2 = [float(v) for v in bb]
        im = im.crop((max(0, x1), max(0, y1), x2, y2)).resize((256, 256))
        batch_keys.append(k)
        batch_imgs.append(preprocess(im))
        if len(batch_imgs) >= 64:
            flush()
    flush()
    np.savez_compressed(EMBED_CACHE, keys=list(out.keys()), emb=np.stack(list(out.values())))
    return out


def pair_features(e1: np.ndarray, e2: np.ndarray) -> np.ndarray:
    """[e1, e2, |e1-e2|] — concat + abs-diff, 1536-d, per the task spec."""
    return np.concatenate([e1, e2, np.abs(e1 - e2)]).astype(np.float32)


# --- training ------------------------------------------------------------------

def train(X: np.ndarray, y: np.ndarray, kind: str, Xval: np.ndarray, yval: np.ndarray):
    if kind == "logistic":
        from sklearn.linear_model import LogisticRegression

        m = LogisticRegression(max_iter=2000, C=1.0)
        m.fit(X, y)
        return m.predict_proba(Xval)[:, 1]
    import torch

    dev = "cuda" if torch.cuda.is_available() else "cpu"
    net = torch.nn.Sequential(
        torch.nn.Linear(X.shape[1], 256), torch.nn.ReLU(),
        torch.nn.Dropout(0.2), torch.nn.Linear(256, 1),
    ).to(dev)
    opt = torch.optim.AdamW(net.parameters(), lr=1e-3, weight_decay=1e-4)
    loss_fn = torch.nn.BCEWithLogitsLoss()
    Xt = torch.tensor(X, device=dev)
    yt = torch.tensor(y, dtype=torch.float32, device=dev)
    n = len(Xt)
    for epoch in range(15):
        perm = torch.randperm(n, device=dev)
        for i in range(0, n, 512):
            idx = perm[i : i + 512]
            opt.zero_grad()
            out = net(Xt[idx]).squeeze(-1)
            loss = loss_fn(out, yt[idx])
            loss.backward()
            opt.step()
    with torch.no_grad():
        pv = net(torch.tensor(Xval, device=dev)).squeeze(-1).cpu().numpy()
    return pv


def main() -> None:
    from sklearn.metrics import roc_auc_score

    random.seed(SEED)
    np.random.seed(SEED)
    ART.mkdir(parents=True, exist_ok=True)
    ensure_env()
    ensure_data()
    positives, negatives = load_pairs()
    print(f"pairs: {len(positives)} positive / {len(negatives)} negative", flush=True)
    keys = sorted({k for pair in positives + negatives for k in pair})
    emb = embed_garments(keys)
    print(f"embedded {len(emb)} garments", flush=True)

    keys = [k for k in keys if k in emb]
    pos = [(a, b) for a, b in positives if a in emb and b in emb]
    neg = [(a, b) for a, b in negatives if a in emb and b in emb]

    def rows(pairs: list[tuple[str, str]]) -> np.ndarray:
        return np.stack([pair_features(emb[a], emb[b]) for a, b in pairs])

    # Split by photo so no image leaks across the boundary.
    photos = sorted({k.split("#")[0] for k in keys})
    rng = random.Random(SEED)
    rng.shuffle(photos)
    cut = int(len(photos) * 0.8)
    train_photos, val_photos = set(photos[:cut]), set(photos[cut:])

    def side(pairs: list[tuple[str, str]], want: set[str]) -> list[tuple[str, str]]:
        return [(a, b) for a, b in pairs if (a.split("#")[0] in want and b.split("#")[0] in want)]

    tr_p, va_p = side(pos, train_photos), side(pos, val_photos)
    tr_n, va_n = side(neg, train_photos), side(neg, val_photos)
    Xtr = np.concatenate([rows(tr_p), rows(tr_n)])
    ytr = np.concatenate([np.ones(len(tr_p)), np.zeros(len(tr_n))])
    Xva = np.concatenate([rows(va_p), rows(va_n)])
    yva = np.concatenate([np.ones(len(va_p)), np.zeros(len(va_n))])
    print(f"train {len(ytr)} / val {len(yva)}", flush=True)

    results = {}
    for kind in ("logistic", "mlp"):
        pv = train(Xtr, ytr, kind, Xva, yva)
        auc = float(roc_auc_score(yva, pv))
        results[kind] = auc
        print(f"{kind}: held-out AUC {auc:.3f}", flush=True)

    random_auc = 0.5
    verdict = "GO" if max(results.values()) >= 0.75 else "NO-GO"
    report = {
        "task": "T-080",
        "source": "DeepFashion2 val co-worn pairs (Polyvore images unavailable — see header)",
        "features": "concat+absdiff of frozen MobileCLIP-S1 512-d",
        "n_train": int(len(ytr)),
        "n_val": int(len(yva)),
        "auc": results,
        "random_auc": random_auc,
        "go_threshold": 0.75,
        "verdict": verdict,
        "seed": SEED,
    }
    (ART / "t080_pair_coherence_report.json").write_text(json.dumps(report, indent=1))
    print(json.dumps(report, indent=1), flush=True)


if __name__ == "__main__":
    main()
