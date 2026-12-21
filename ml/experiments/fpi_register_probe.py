#!/usr/bin/env python3
"""
Style register — FPI/fashionpedia GT-label probe (T-113 Phase B, arm b).
Q-013 GO (Onyx, 2026-12-18 19:20): Phase A (Polyvore text weak labels) was
NO-GO on both batteries (register 0.5257 / shoe 0.5604 mean OvR AUC, gate
0.65), so this is the second arm — label side swapped from retail text to
GT outfit composition.

Run on a persistent Colab CPU session (no T4 contention — Yves holds it):

    colab new --session viv-t113-fpi-register
    colab upload -s viv-t113-fpi-register /tmp/opencode/t113_fpi_register.tar /content/t113_fpi_register.tar
    colab exec -s viv-t113-fpi-register --file /dev/stdin --timeout 14400 < ml/experiments/fpi_register_probe.py

Input: tar built by `fpi_register_probe_prep.py` (labels.jsonl = outfit-level
register labels from the deterministic rule table + selected crops,
fashionpedia-train GT, ~3.6k outfits / ~16k crops).

Method (identical to Phase A, `register_probe.py`, for comparability):
  - frozen MobileCLIP-S1 encoder (same release artifact, same 256px
    ImageNet normalization, L2-normalized 512-d embeddings)
  - outfit embedding = mean of its garment-crop embeddings, L2-normalized
    (register is an outfit-level read — D1, PERCEPTION_DIMENSIONS row D1)
  - per-class 5-fold one-vs-rest logistic probe; gate = mean OvR ROC-AUC
    >= 0.65 AND within-group lift > 0.03, classes < 200 excluded from the
    gate mean (weak-label coverage). Within-group guard = within outfit
    slot-set (controls "register is just a proxy for garment composition").

Self-persistence: eval uploads to ml/artifacts/fpi_register_eval.json via
the GitHub contents API on success AND crash (the VM is not trusted with
results — v2 lesson); EVAL_B64 on stdout as tertiary.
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

import numpy as np
from PIL import Image

SEED = 20261219
MIN_PER_CLASS = 200
SIZE = 256
MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)
TAR = Path("/content/t113_fpi_register.tar")
OUT_DIR = Path("/content/fpi_reg")

RULE_TABLE = """
  1. evening    — dress/jumpsuit + a formality-3 crop (dressy read)
  2. workwear   — tie, or shirt+bottom+tailoring (jacket/vest/coat/belt)
  3. athleisure — tights/stockings + t-shirt/top without outerwear
  4. heritage   — >=1 heavy-material garment + structured layering
                  (coat/jacket/sweater/cardigan) + shirt/tie/belt
  5. street     — t-shirt/top + outerwear, no formality-3 crop
  6. boho       — dress/skirt + hat (free-spirited layering)
  7. minimal    — <=3 garments, all-neutral palette, no hat/scarf/outerwear
  (first match wins; unmatched outfits = negative pool; priority order
  biases distinct reads first — full table in fpi_register_probe_prep.py)
"""


def pip_install() -> None:
    pkgs = ["-q", "onnxruntime", "scikit-learn", "pillow", "numpy"]
    print("pip " + " ".join(pkgs), flush=True)
    subprocess.run([sys.executable, "-m", "pip", "install", *pkgs], check=True)


def fetch_encoder() -> Path:
    """Download styleme_vision_v2.zip from the private vision-v2 release."""
    token = os.environ.get("GH_TOKEN")
    repo = os.environ.get("GH_REPO", "anaypurohit0907/StyleMe.ai")
    out = Path("/content/mobileclip_s1_image.onnx")
    if out.exists():
        return out
    hdr = {"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json"}
    url = f"https://api.github.com/repos/{repo}/releases"
    req = urllib.request.Request(url, headers=hdr)
    rel = json.load(urllib.request.urlopen(req))
    rid = next(r["id"] for r in rel if r["tag_name"] == "vision-v2")
    url = f"https://api.github.com/repos/{repo}/releases/{rid}/assets"
    assets = json.load(urllib.request.urlopen(urllib.request.Request(url, headers=hdr)))
    aid = next(a["id"] for a in assets if a["name"] == "styleme_vision_v2.zip")
    url = f"https://api.github.com/repos/{repo}/releases/assets/{aid}"
    req = urllib.request.Request(url, headers={**hdr, "Accept": "application/octet-stream"})
    zpath = Path("/content/styleme_vision_v2.zip")
    with urllib.request.urlopen(req) as r, open(zpath, "wb") as f:
        f.write(r.read())
    subprocess.run(["unzip", "-o", str(zpath), "mobileclip_s1_image.onnx", "-d", "/content/vision"], check=True)
    src = Path("/content/vision/mobileclip_s1_image.onnx")
    out.write_bytes(src.read_bytes())
    print(f"encoder ready: {out} ({out.stat().st_size/1e6:.0f} MB)", flush=True)
    return out


def probe_battery(name: str, classes: list[str], X: np.ndarray, y: np.ndarray, group: np.ndarray) -> dict:
    """One-vs-rest 5-fold logistic probes + AUC; within-group AUC guard
    (identical to Phase A; group = outfit slot-set here)."""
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
            lr = LogisticRegression(max_iter=2000, C=1.0)
            lr.fit(X[tr], ybin[tr])
            probs[te] = lr.predict_proba(X[te])[:, 1]
        auc_all = float(roc_auc_score(ybin, probs))
        majority = max(ybin.mean(), 1 - ybin.mean())
        # within-group guard: within outfit slot-set (register vs composition proxy)
        ok_groups = [
            g for g in set(group.tolist())
            if g != "other" and ((group == g) & (y == cls)).sum() >= 30
        ]
        sub = np.isin(group, ok_groups)
        auc_grp = (
            float(roc_auc_score(ybin[sub], probs[sub]))
            if sub.sum() > 60 and 0 < ybin[sub].sum() < sub.sum()
            else None
        )
        report["classes"][cls] = {
            "n": n,
            "auc_overall": round(auc_all, 4),
            "auc_within_group": round(auc_grp, 4) if auc_grp else None,
            "acc_vs_majority": round(float((probs > 0.5).mean() / max(majority, 1e-9)), 3),
        }
        aucs.append(auc_all)
        if auc_grp:
            lifts.append(auc_grp - 0.5)
        print(
            f"[{name}] {cls:13s} n={n:4d} AUC={auc_all:.3f} within-group={auc_grp}",
            flush=True,
        )
    mean_auc = float(np.mean(aucs)) if aucs else 0.0
    mean_lift = float(np.mean(lifts)) if lifts else 0.0
    go = mean_auc >= 0.65 and mean_lift > 0.03
    report["gate"] = {
        "mean_auc_overall": round(mean_auc, 4),
        "mean_within_group_lift": round(mean_lift, 4),
        "verdict": "GO" if go else "NO-GO",
        "rule": "mean AUC>=0.65 AND within-group lift>0.03 (same gate as Phase A; guard = within slot-set)",
    }
    return report


def upload_eval(blob: str, status: str = "complete") -> None:
    """Persist the eval to GitHub — contents API, base-sha re-read, one retry
    on 409 (swarm pushes concurrently to main). Same pattern as Phase A."""
    token = os.environ.get("GH_TOKEN")
    repo = os.environ.get("GH_REPO", "anaypurohit0907/StyleMe.ai")
    if not token:
        print("upload_eval: no GH_TOKEN — eval NOT persisted", flush=True)
        return
    import urllib.error

    url = f"https://api.github.com/repos/{repo}/contents/ml/artifacts/fpi_register_eval.json"
    hdr = {"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json"}
    payload = {
        "message": f"ml: T-113 FPI register probe eval ({status})",
        "content": base64.b64encode(blob.encode()).decode(),
    }
    try:
        meta = json.load(urllib.request.urlopen(urllib.request.Request(url, headers=hdr)))
        payload["sha"] = meta["sha"]
    except urllib.error.HTTPError as e:
        if e.code != 404:
            print(f"upload_eval: base read failed ({e.code})", flush=True)
            return
    for attempt in (1, 2):
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode(),
            headers={**hdr, "Content-Type": "application/json"},
            method="PUT",
        )
        try:
            json.load(urllib.request.urlopen(req))
            print(f"EVAL_UPLOADED: {status} (attempt {attempt})", flush=True)
            return
        except urllib.error.HTTPError as e:
            if e.code == 409 and attempt == 1:
                try:
                    meta = json.load(urllib.request.urlopen(urllib.request.Request(url, headers=hdr)))
                    payload["sha"] = meta["sha"]
                    continue
                except Exception:
                    pass
            print(f"upload_eval failed ({e.code}): {e.read()[:200]!r}", flush=True)


def main() -> None:
    t0 = time.time()
    print("T-113 FPI register probe (arm b, Q-013)", flush=True)

    pip_install()
    import onnxruntime as ort

    if not TAR.exists():
        raise SystemExit(f"missing {TAR} — run `colab upload` first")
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    with tarfile.open(TAR) as t:
        t.extractall(OUT_DIR, filter="data")
    labels = [json.loads(line) for line in (OUT_DIR / "labels.jsonl").read_text().splitlines() if line]
    print(f"labels: {len(labels)} outfits, {sum(len(o['crops']) for o in labels)} crops", flush=True)

    enc = fetch_encoder()
    sess = ort.InferenceSession(str(enc), providers=["CUDAExecutionProvider", "CPUExecutionProvider"])
    in_name = sess.get_inputs()[0].name

    def embed(img: Image.Image) -> np.ndarray:
        img = img.convert("RGB").resize((SIZE, SIZE), Image.BILINEAR)
        # T-161: MobileCLIP-S1 expects raw 0..1 (no mean/std normalization).
        x = np.asarray(img, dtype=np.float32) / 255.0
        x = x.transpose(2, 0, 1)[None]
        out = sess.run(None, {in_name: x})[0][0]
        return out / (np.linalg.norm(out) + 1e-9)

    feats, ys, groups = [], [], []
    n_crops = n_skip = 0
    for i, o in enumerate(labels):
        vecs = []
        for c in o["crops"]:
            p = OUT_DIR / "crops" / c
            if not p.exists():
                n_skip += 1
                continue
            try:
                vecs.append(embed(Image.open(p)))
            except Exception as e:
                n_skip += 1
                print(f"embed fail {c}: {e}", flush=True)
            n_crops += 1
        if not vecs:
            continue
        v = np.mean(vecs, axis=0)
        feats.append(v / (np.linalg.norm(v) + 1e-9))
        ys.append(o["register"] or "__none__")
        groups.append("|".join(o.get("slots") or []) or "other")
        if (i + 1) % 250 == 0:
            rate = (i + 1) / max(time.time() - t0, 1e-9)
            print(
                f"outfits={i+1}/{len(labels)} crops={n_crops} skipped={n_skip} "
                f"eta={((len(labels)-i-1)/rate)/60:.0f}min {time.time()-t0:.0f}s",
                flush=True,
            )

    print(f"embedded {len(feats)} outfits from {n_crops} crops ({n_skip} skipped)", flush=True)
    X = np.stack(feats)
    y = np.array(ys)
    g = np.array(groups)
    classes = sorted(set(y.tolist()) - {"__none__"})
    print("classes:", {c: int((y == c).sum()) for c in classes}, flush=True)

    result: dict = {
        "probe": "fpi_register (T-113 Phase B, arm b — Q-013 GO)",
        "label_source": (
            "fashionpedia-train GT category names + tagger material/formality/colors, "
            "outfit-level deterministic rule table (fpi_register_probe_prep.py)"
        ),
        "rule_table": RULE_TABLE,
        "embedding": "frozen MobileCLIP-S1, outfit = L2-normalized mean of crop embeddings",
        "elapsed_s": round(time.time() - t0, 1),
    }
    kept = [c for c in classes if int((y == c).sum()) >= MIN_PER_CLASS]
    m = np.isin(y, kept + ["__none__"])
    result["style_register"] = probe_battery("register", kept, X[m], y[m], g[m])
    result["style_register"]["class_counts"] = {c: int((y == c).sum()) for c in classes}
    result["style_register"]["negatives"] = int((y == "__none__").sum())
    result["outfits"] = int(len(y))
    result["crops_embedded"] = int(n_crops)
    print("partial caps note: classes below MIN_PER_CLASS are excluded from the gate mean (corpus coverage)", flush=True)

    blob = json.dumps(result, indent=1)
    print(blob, flush=True)
    out = Path("/content/fpi_register_eval.json")
    out.write_text(blob)
    upload_eval(blob, "complete")
    print("EVAL_B64:" + base64.b64encode(blob.encode()).decode(), flush=True)


if __name__ == "__main__":
    try:
        main()
    except Exception:
        # Crash before eval completion: persist a record so the run is never
        # silently lost (VM recycling / client SIGTERM possible).
        import traceback

        rec = json.dumps(
            {
                "probe": "fpi_register (T-113 Phase B, arm b — Q-013 GO)",
                "error": traceback.format_exc(limit=5),
                "note": "probe crashed before eval completion; partial progress was printed to the client log",
            },
            indent=1,
        )
        print("PROBE-CRASH:\n" + rec, flush=True)
        upload_eval(rec, "crash")
        raise
