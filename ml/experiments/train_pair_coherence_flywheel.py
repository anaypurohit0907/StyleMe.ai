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


def load_outfits() -> list[dict]:
    """Outfits whose crops are all present, from sources with local bytes
    (polyvore items are single-garment flat-lays: no co-worn outfits;
    fashionpedia phase-1 bytes stayed on the T-096 VM).

    v2: drop only true junk crops — audit_reason containing "mask empty"
    (empty GT mask → raw bbox crop with background: unsegmented garbage for
    embedding). The other audit reasons are label-remap notes ("GT 'X' -> Y")
    and probe disagreements — the flag on the train source marks ~100% of
    rows for review, NOT bad crops; blanket-filtering it deleted the whole
    corpus (v2 crash).
    """
    outfits = []
    missing = 0
    junk = 0
    for line in open(ROOT / "pairs_all.jsonl"):
        o = json.loads(line)
        g = []
        for x in o["garments"]:
            if x.get("audit") and "mask empty" in (x.get("audit_reason") or ""):
                junk += 1
                continue
            g.append(x)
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
    print(f"outfits with local bytes: {len(outfits)} (junk 'mask empty' crops dropped: {junk}; missing refs: {missing})", flush=True)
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
    Xtr = np.stack(Xtr_p + Xtr_n)
    ytr = np.array(ytr_p + ytr_n)
    Xva = np.stack(Xva_p + Xva_n)
    yva = np.array(yva_p + yva_n)
    print(f"train {Xtr.shape} (pos {len(ytr_p)}) / val {Xva.shape} (pos {len(yva_p)})", flush=True)

    from sklearn.linear_model import LogisticRegression
    from sklearn.metrics import roc_auc_score

    lr = LogisticRegression(max_iter=2000, C=1.0).fit(Xtr, ytr)
    auc = float(roc_auc_score(yva, lr.predict_proba(Xva)[:, 1]))

    # Cross-eval: the PRODUCTION DF2 head on the same flywheel val split.
    # Decides whether the corpus is intrinsically harder (both low) or the
    # retrain underperforms (flywheel low, production high).
    prod_auc = None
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
    except Exception as exc:  # diagnostic only — never blocks the run
        print(f"production-head cross-eval skipped: {exc}", flush=True)

    report = {
        "corpus": "flywheel-corpus-1",
        "spec": "v2 white-composite + audit-filtered",
        "n_train": int(len(ytr)),
        "n_val": int(len(yva)),
        "logistic_auc": round(auc, 4),
        "production_df2_head_auc_on_flywheel_val": round(prod_auc, 4) if prod_auc is not None else None,
        "baseline_df2_auc": BASELINE_AUC,
        "elapsed_s": round(time.time() - t0, 1),
    }
    print(json.dumps(report, indent=1), flush=True)

    if auc < BASELINE_AUC:
        print(f"NO-GO: {auc:.4f} < baseline {BASELINE_AUC} — weights NOT exported", flush=True)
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
