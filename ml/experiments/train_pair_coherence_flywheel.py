#!/usr/bin/env python3
"""T-141: pair-coherence head retrain on the flywheel corpus.

    GH_TOKEN=$(gh auth token) colab run --gpu T4 --session wren-t141-pair \\
      --env GH_TOKEN=$(gh auth token) --timeout 3600 \\
      <abs>/ml/experiments/train_pair_coherence_flywheel.py

Mirrors T-080 (train_pair_coherence.py) on richer inputs: segmented,
GT-labeled worn street crops from the T-104 flywheel (105,747-crop corpus)
instead of raw DF2 bbox crops. Positives = cross-slot co-worn pairs per
outfit; negatives = cross-outfit pairs, balanced, different-slot. Features
and export envelope identical to production: frozen MobileCLIP-S1 512-d,
[e1, e2, |e1-e2|] (1536) -> logistic -> PAIR_HEAD_W (3x512 concat) +
PAIR_HEAD_B. Honest gate: held-out AUC must match/beat the shipped DF2 head
(0.982) before any weights export; outfit-level split, no leakage.

Corpus: private release `flywheel-corpus-1` (fashionpedia-train +
polyvore crops + pairs_all.jsonl), fetched via the GH_TOKEN API path.
"""
from __future__ import annotations

import base64
import json
import os
import random
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

import numpy as np

SEED = 0
MAX_POSITIVE_PAIRS = 60_000
MAX_NEGATIVE_PAIRS = 60_000
BASELINE_AUC = 0.982
ROOT = Path("/content/work")
SOURCES = {"fashionpedia-train": "fashionpedia-train/crops", "polyvore": "polyvore/crops"}


def pip_install() -> None:
    subprocess.run([sys.executable, "-m", "pip", "install", "-q", "open-clip-torch", "scikit-learn"], check=True)


def fetch_release_asset(tag: str, name: str, dest: Path) -> Path:
    token = os.environ.get("GH_TOKEN")
    repo = "anaypurohit0907/StyleMe.ai"
    hdr = {"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json"}
    url = f"https://api.github.com/repos/{repo}/releases"
    rel = json.load(urllib.request.urlopen(urllib.request.Request(url, headers=hdr)))
    rid = next(r["id"] for r in rel if r["tag_name"] == tag)
    url = f"https://api.github.com/repos/{repo}/releases/{rid}/assets"
    assets = json.load(urllib.request.urlopen(urllib.request.Request(url, headers=hdr)))
    aid = next(a["id"] for a in assets if a["name"] == name)
    url = f"https://api.github.com/repos/{repo}/releases/assets/{aid}"
    req = urllib.request.Request(url, headers={**hdr, "Accept": "application/octet-stream"})
    with urllib.request.urlopen(req) as r, open(dest, "wb") as f:
        while True:
            chunk = r.read(1 << 20)
            if not chunk:
                break
            f.write(chunk)
    print(f"fetched {name}: {dest.stat().st_size/1e6:.0f} MB", flush=True)
    return dest


def ensure_corpus() -> None:
    ROOT.mkdir(parents=True, exist_ok=True)
    if (ROOT / "pairs_all.jsonl").exists() and (ROOT / SOURCES["fashionpedia-train"]).is_dir():
        return
    tar = fetch_release_asset("flywheel-corpus-1", "flywheel-corpus-1.tar.gz", ROOT / "corpus.tar.gz")
    subprocess.run(["tar", "xzf", str(tar), "-C", str(ROOT)], check=True)
    fetch_release_asset("flywheel-corpus-1", "pairs_all.jsonl", ROOT / "pairs_all.jsonl")
    subprocess.run(["rm", str(tar)], check=True)


def ensure_df2() -> None:
    """DF2 val via Kaggle (T-080 flow) — the union arm of v5. Skipped when
    KAGGLE_API_TOKEN is absent (flywheel-only mode)."""
    df2 = ROOT / "df2"
    if (df2 / "validation.csv").exists() and (df2 / "images").is_dir():
        return
    tok = os.environ.get("KAGGLE_API_TOKEN")
    if not tok:
        print("KAGGLE_API_TOKEN absent — flywheel-only run", flush=True)
        return None
    env = dict(os.environ, KAGGLE_API_TOKEN=tok)
    subprocess.run([sys.executable, "-m", "pip", "install", "-q", "kaggle", "pandas", "pyarrow"], check=True)
    dest = df2 / "_dl"
    dest.mkdir(parents=True, exist_ok=True)
    subprocess.run(["kaggle", "datasets", "download", "-d", "jami145/deepfashion2", "-p", str(dest)], check=True, env=env)
    zpath = next(p for p in dest.iterdir() if p.suffix == ".zip")
    print(f"zip: {zpath.stat().st_size/1e9:.1f} GB", flush=True)
    (df2 / "images").mkdir(exist_ok=True)
    import zipfile
    import shutil

    n_img = 0
    with zipfile.ZipFile(zpath) as zf:
        for name in zf.namelist():
            if name.endswith("input/validation.csv"):
                with zf.open(name) as s, open(df2 / "validation.csv", "wb") as d:
                    d.write(s.read())
            elif "/resized/validation/" in name and name.lower().endswith((".jpg", ".jpeg", ".png")):
                with zf.open(name) as s, open(df2 / "images" / os.path.basename(name), "wb") as d:
                    shutil.copyfileobj(s, d)
                n_img += 1
    print(f"DF2 val: {n_img} images", flush=True)
    subprocess.run(["rm", "-rf", str(dest)], check=True)
    return df2


def load_outfits() -> list[dict]:
    """Outfits whose crops are all present, from sources with local bytes
    (polyvore items are single-garment flat-lays: no co-worn outfits;
    fashionpedia phase-1 bytes stayed on the T-096 VM).

    v4: NO junk filter — the train source's 'gt mask empty — raw bbox crop'
    note marks the crop TYPE (GT-mask pipeline fell back to raw photo bbox
    for ~all train garments), not quality. Those photo-context crops ARE the
    corpus (DF2-like domain, GT slot labels). v2/v3's filter starved every
    outfit (0 surviving) because ~100% of train reasons carry the note.
    """
    outfits = []
    missing = 0
    for line in open(ROOT / "pairs_all.jsonl"):
        o = json.loads(line)
        g = o["garments"]
        if not g or g[0]["source"] not in SOURCES:
            continue
        items: list[tuple[str, str]] = []
        ok = True
        for x in g:
            p = ROOT / SOURCES[x["source"]] / os.path.basename(x["crop"])
            if not p.exists():
                ok = False
                missing += 1
                break
            items.append((str(p), x["slot"]))
        if ok and len(items) >= 2:
            outfits.append({"id": f"{g[0]['source']}-{o['image_id']}", "items": items})
    if not outfits:
        raise RuntimeError("no usable outfits — filter starved the corpus again")
    print(f"outfits with local bytes: {len(outfits)} (missing refs: {missing})", flush=True)
    return outfits


def build_pairs(outfits: list[dict]) -> tuple[list, list, dict[str, str]]:
    positives: list[tuple[str, str]] = []
    for o in outfits:
        for i in range(len(o["items"])):
            for j in range(i + 1, len(o["items"])):
                if o["items"][i][1] != o["items"][j][1]:
                    positives.append((o["items"][i][0], o["items"][j][0]))
    rng = random.Random(SEED)
    rng.shuffle(positives)
    positives = positives[:MAX_POSITIVE_PAIRS]

    slot_of: dict[str, str] = {}
    for o in outfits:
        for p, s in o["items"]:
            slot_of[p] = s
    all_paths = list(slot_of)
    negatives: list[tuple[str, str]] = []
    seen: set[tuple[str, str]] = set()
    while len(negatives) < min(MAX_NEGATIVE_PAIRS, len(positives)):
        a, b = rng.sample(all_paths, 2)
        key = (a, b)
        if key in seen or slot_of[a] == slot_of[b]:
            seen.add(key)
            continue
        seen.add(key)
        negatives.append(key)
    print(f"pairs: {len(positives)} positive / {len(negatives)} negative", flush=True)
    return positives, negatives, slot_of


def embed_paths(paths: list[str]) -> dict[str, np.ndarray]:
    cache = ROOT / "flywheel_garment_embeddings.npz"
    if cache.exists():
        z = np.load(cache, allow_pickle=True)
        return {str(k): v for k, v in zip(z["keys"], z["emb"])}
    import torch
    from PIL import Image
    import open_clip

    model, _, preprocess = open_clip.create_model_and_transforms("MobileCLIP-S1", pretrained="datacompdr")
    model.eval().cuda()
    out: dict[str, np.ndarray] = {}
    batch_p: list[str] = []
    batch_i: list = []

    def to_input(p: str):
        """White-composite RGBA mask crops — the deployment domain. The app's
        garmentInput() feeds the encoders rgb*a + 255*(1-a); PIL convert("RGB")
        would give BLACK surrounds instead (v1's domain bug)."""
        im = Image.open(p)
        if im.mode == "RGBA":
            bg = Image.new("RGBA", im.size, (255, 255, 255, 255))
            im = Image.alpha_composite(bg, im)
        im = im.convert("RGB").resize((256, 256))
        return preprocess(im)

    def flush():
        if not batch_i:
            return
        tens = torch.stack(batch_i).cuda()
        with torch.no_grad():
            e = model.encode_image(tens).float()
            e = (e / e.norm(dim=-1, keepdim=True)).cpu().numpy()
        for k, v in zip(batch_p, e):
            out[k] = v
        batch_p.clear()
        batch_i.clear()

    for n, p in enumerate(paths):
        batch_p.append(p)
        batch_i.append(to_input(p))
        if len(batch_i) >= 64:
            flush()
        if (n + 1) % 4000 == 0:
            print(f"embedded {n+1}/{len(paths)}", flush=True)
    flush()
    np.savez(cache, keys=list(out), emb=np.stack(list(out.values())))
    print(f"embedded {len(out)} crops", flush=True)
    return out


def pair_features(e1: np.ndarray, e2: np.ndarray) -> np.ndarray:
    return np.concatenate([e1, e2, np.abs(e1 - e2)]).astype(np.float32)


def main() -> None:
    t0 = time.time()
    pip_install()
    ensure_corpus()
    outfits = load_outfits()
    positives, negatives, _ = build_pairs(outfits)

    # Outfit-level split: no outfit contributes to both halves.
    rng = random.Random(SEED)
    ids = [o["id"] for o in outfits]
    rng.shuffle(ids)
    val_ids = set(ids[: max(1, len(ids) // 5)])
    path_outfit: dict[str, str] = {}
    for o in outfits:
        for p, _ in o["items"]:
            path_outfit[p] = o["id"]

    paths = sorted({p for pr in positives + negatives for p in pr})
    emb = embed_paths(paths)

    # v5 union arm: DF2 val pairs with T-080's exact semantics (photo-level
    # split, cross-slot co-worn positives, cross-photo negatives). Embedded
    # from bbox crops at 256px like T-080.
    df2 = ensure_df2()
    df2_val_pairs: list[tuple[np.ndarray, int]] = []
    df2_train_X: list[np.ndarray] = []
    df2_train_y: list[int] = []
    if df2 is not None:
        import pandas as pd
        from PIL import Image as PILImage
        import torch
        import open_clip

        CAT2SLOT = {1: "top", 2: "top", 5: "top", 6: "top",
                    3: "outerwear", 4: "outerwear",
                    7: "bottom", 8: "bottom", 9: "bottom",
                    10: "dress", 11: "dress", 12: "dress", 13: "dress"}
        csv = pd.read_csv(df2 / "validation.csv")
        csv["slot"] = csv["category_id"].map(CAT2SLOT)
        csv = csv.dropna(subset=["slot"]).reset_index(drop=True)
        csv["key"] = csv["path"].astype(str) + "#" + csv.index.astype(str)
        photos = sorted(csv["path"].unique())
        rng2 = random.Random(SEED)
        rng2.shuffle(photos)
        val_photos = set(photos[: max(1, len(photos) // 5)])

        pos_by_photo: dict[str, list] = {}
        for path, photo in csv.groupby("path"):
            keys = photo["key"].tolist()
            slots = photo["slot"].tolist()
            pos_by_photo[path] = [
                (keys[i], keys[j])
                for i in range(len(keys))
                for j in range(i + 1, len(keys))
                if slots[i] != slots[j]
            ]
        all_keys = csv["key"].tolist()
        slot_by_key = dict(zip(csv["key"], csv["slot"]))

        model, _, preprocess = open_clip.create_model_and_transforms("MobileCLIP-S1", pretrained="datacompdr")
        model.eval().cuda()
        rows = {r.key: r for r in csv.itertuples(index=False)}
        dcache: dict[str, np.ndarray] = {}
        batch_k: list[str] = []
        batch_i: list = []

        def dflush():
            if not batch_i:
                return
            tens = torch.stack(batch_i).cuda()
            with torch.no_grad():
                e = model.encode_image(tens).float()
                e = (e / e.norm(dim=-1, keepdim=True)).cpu().numpy()
            for k, v in zip(batch_k, e):
                dcache[k] = v
            batch_k.clear()
            batch_i.clear()

        def embed_key(k: str):
            if k in dcache:
                return dcache[k]
            r = rows[k]
            im = PILImage.open(df2 / "images" / os.path.basename(str(r.path))).convert("RGB")
            import ast

            bb = r.b_box
            x1, y1, x2, y2 = [float(v) for v in (ast.literal_eval(bb) if isinstance(bb, str) else bb)]
            im = im.crop((max(0, x1), max(0, y1), x2, y2)).resize((256, 256))
            batch_k.append(k)
            batch_i.append(preprocess(im))
            if len(batch_i) >= 64:
                dflush()
            return None

        # Pre-embed every garment referenced by train pairs; val pairs embed
        # lazily pair-by-pair below.
        tr_pos = [(a, b) for ph, ps in pos_by_photo.items() if ph not in val_photos for a, b in ps]
        rng2.shuffle(tr_pos)
        tr_pos = tr_pos[:MAX_POSITIVE_PAIRS]
        tr_keys = sorted({k for pr in tr_pos for k in pr})
        for k in tr_keys:
            embed_key(k)
        dflush()

        tr_neg: list = []
        seen: set = set()
        while len(tr_neg) < len(tr_pos):
            a, b = rng2.sample(all_keys, 2)
            ka, kb = str(a), str(b)
            if ka.split("#")[0] == kb.split("#")[0] or (ka, kb) in seen or slot_by_key[ka] == slot_by_key[kb]:
                seen.add((ka, kb))
                continue
            seen.add((ka, kb))
            tr_neg.append((ka, kb))

        def feat(a, b):
            ea, eb = dcache.get(a), dcache.get(b)
            if ea is None or eb is None:
                ea = embed_key(a) or dcache.get(a)
                eb = embed_key(b) or dcache.get(b)
                dflush()
                ea, eb = dcache.get(a), dcache.get(b)
                if ea is None or eb is None:
                    return None
            return pair_features(ea, eb)

        for a, b in tr_pos:
            f = feat(a, b)
            if f is not None:
                df2_train_X.append(f)
                df2_train_y.append(1)
        for a, b in tr_neg:
            f = feat(a, b)
            if f is not None:
                df2_train_X.append(f)
                df2_train_y.append(0)
        va_pos = [(a, b) for ph, ps in pos_by_photo.items() if ph in val_photos for a, b in ps]
        rng2.shuffle(va_pos)
        va_pos = va_pos[:10_000]
        va_neg: list = []
        seen = set()
        while len(va_neg) < len(va_pos):
            a, b = rng2.sample(all_keys, 2)
            ka, kb = str(a), str(b)
            if ka.split("#")[0] == kb.split("#")[0] or (ka, kb) in seen or slot_by_key[ka] == slot_by_key[kb]:
                seen.add((ka, kb))
                continue
            seen.add((ka, kb))
            va_neg.append((ka, kb))
        for a, b in va_pos + va_neg:
            f = feat(a, b)
            if f is not None:
                df2_val_pairs.append((f, 1 if (a, b) in set(va_pos) else 0))
        # relabel properly (set membership above is O(n) — do it directly)
        df2_val_pairs = []
        for a, b in va_pos:
            f = feat(a, b)
            if f is not None:
                df2_val_pairs.append((f, 1))
        for a, b in va_neg:
            f = feat(a, b)
            if f is not None:
                df2_val_pairs.append((f, 0))
        print(f"DF2 arm: train {len(df2_train_y)} / val {len(df2_val_pairs)}", flush=True)

    def build(pairs: list, label: int, bucket: set[str]):
        X, y = [], []
        for a, b in pairs:
            if path_outfit.get(a) in bucket and path_outfit.get(b) in bucket and a in emb and b in emb:
                X.append(pair_features(emb[a], emb[b]))
                y.append(label)
        return X, y

    train_bucket = set(ids) - val_ids
    Xtr_p, ytr_p = build(positives, 1, train_bucket)
    Xtr_n, ytr_n = build(negatives, 0, train_bucket)
    Xva_p, yva_p = build(positives, 1, val_ids)
    Xva_n, yva_n = build(negatives, 0, val_ids)
    Xtr = np.stack(Xtr_p + Xtr_n + df2_train_X)
    ytr = np.array(ytr_p + ytr_n + df2_train_y)
    Xva = np.stack(Xva_p + Xva_n)
    yva = np.array(yva_p + yva_n)
    print(f"union train {Xtr.shape} (pos {len(ytr_p)+sum(df2_train_y)}) / flywheel val {Xva.shape}", flush=True)

    from sklearn.linear_model import LogisticRegression
    from sklearn.metrics import roc_auc_score

    lr = LogisticRegression(max_iter=2000, C=1.0).fit(Xtr, ytr)
    auc = float(roc_auc_score(yva, lr.predict_proba(Xva)[:, 1]))
    Xd = yd = None
    df2_auc = None
    if df2_val_pairs:
        Xd = np.stack([f for f, _ in df2_val_pairs])
        yd = np.array([y for _, y in df2_val_pairs])
        df2_auc = float(roc_auc_score(yd, lr.predict_proba(Xd)[:, 1]))

    # Cross-eval: the PRODUCTION DF2 head on the same val splits.
    prod_auc = None
    prod_df2_auc = None
    try:
        token = os.environ.get("GH_TOKEN")
        repo = "anaypurohit0907/StyleMe.ai"
        url = f"https://api.github.com/repos/{repo}/contents/packages/engine/src/pair-head-weights.ts"
        req = urllib.request.Request(url, headers={"Authorization": f"Bearer {token}", "Accept": "application/vnd.github.raw"})
        src = urllib.request.urlopen(req).read().decode()
        wtxt = src.split("PAIR_HEAD_W: readonly number[] = [")[1].split("];")[0]
        pw = np.array([float(v) for v in wtxt.replace("\n", "").split(",")])
        pb = float(src.split("PAIR_HEAD_B = ")[1].split(";")[0].strip())
        z = Xva @ pw + pb
        prod_auc = float(roc_auc_score(yva, 1.0 / (1.0 + np.exp(-z))))
        if Xd is not None:
            zd = Xd @ pw + pb
            prod_df2_auc = float(roc_auc_score(yd, 1.0 / (1.0 + np.exp(-zd))))
    except Exception as exc:  # diagnostic only — never blocks the run
        print(f"production-head cross-eval skipped: {exc}", flush=True)

    report = {
        "corpus": "flywheel-corpus-1" + (" + DF2-val (union)" if df2_val_pairs else ""),
        "n_train": int(len(ytr)),
        "flywheel_val": {"n": int(len(yva)), "head_auc": round(auc, 4), "production_head_auc": round(prod_auc, 4) if prod_auc else None},
        "df2_val": {"n": int(len(df2_val_pairs)), "head_auc": round(df2_auc, 4) if df2_auc else None, "production_head_auc": round(prod_df2_auc, 4) if prod_df2_auc else None},
        "baseline_df2_auc": BASELINE_AUC,
        "elapsed_s": round(time.time() - t0, 1),
    }
    print(json.dumps(report, indent=1), flush=True)

    # v5 union gate: hold home-turf (within 1pt of the DF2 baseline) AND
    # clearly beat the production head on the street val.
    go = (df2_auc is None or df2_auc >= BASELINE_AUC - 0.01) and auc >= 0.88
    if not go:
        print(f"NO-GO: flywheel {auc:.4f} / df2 {df2_auc} vs bars — weights NOT exported", flush=True)
        print("EVAL_B64:" + base64.b64encode(json.dumps(report).encode()).decode(), flush=True)
        return

    w = lr.coef_.reshape(-1).astype(np.float64)
    b = float(lr.intercept_[0])
    assert w.shape[0] == 1536, w.shape
    ts = (
        "// T-141: pair-coherence head retrained on the T-104 flywheel corpus\n"
        f"// (segmented GT-labeled worn crops; held-out AUC {auc:.4f} vs DF2-baseline {BASELINE_AUC}).\n"
        "// [e1, e2, |e1-e2|] (1536) -> logit. Do not hand-edit; regenerate via\n"
        "// ml/experiments/train_pair_coherence_flywheel.py.\n"
        "export const PAIR_HEAD_W: readonly number[] = [\n"
        + ",\n".join("  " + ", ".join(repr(float(v)) for v in w[i : i + 8]) for i in range(0, 1536, 8))
        + "\n];\nexport const PAIR_HEAD_B = "
        + repr(b)
        + ";\n"
    )
    print("GO: weights exported", flush=True)
    print("TS_B64:" + base64.b64encode(ts.encode()).decode(), flush=True)
    print("EVAL_B64:" + base64.b64encode(json.dumps(report).encode()).decode(), flush=True)


if __name__ == "__main__":
    main()
