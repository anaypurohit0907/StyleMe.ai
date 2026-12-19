#!/usr/bin/env python3
"""
Heel-band signal probe — T-154 (D16) honest gate, before any schema/engine work.

D16 (docs/PERCEPTION_DIMENSIONS.md row D16 / pod-2 axis #11): heel height band
(flat / low / mid / high) from shoe-mask geometry — "mask aspect + heel-region
contrast", retail band labels supervise. Kills G4 (party floor: f2 shoes under
f4 dress) + G8 (proportion). T-113's embedding route for shoes was NO-GO
(label-starved); this is the pixel/geometry proxy lane — classical CV, zero
training.

Run on a persistent Colab CPU session (u2netp uploaded, no release fetch):

    colab new --session viv-t154-heel-band
    colab upload -s viv-t154-heel-band apps/mobile/assets/vision/u2netp.onnx /content/u2netp.onnx
    colab upload -s viv-t154-heel-band ml/experiments/heel_band_probe.py /content/heel_band_probe.py
    colab exec -s viv-t154-heel-band --file ml/experiments/heel_band_probe.py --timeout 14400

Data + method:
  - labels: Marqo/polyvore shoe-category items, retail text parsed to bands
    (weak labels, same source/coverage as T-113 Phase A — 61.9% of shoe items
    carry a shoe-class word; band coverage is a subset)
  - mask: u2netp (the exact on-device model, 320x320, same ImageNet
    normalization + min-max + 0.5 threshold as apps/mobile/src/lib/segment.ts),
    largest connected component = cleanMask's primary-component intent
  - features (orientation-agnostic; the shoe faces either way in styled photos):
      aspect        — mask bbox h/w (construction/length confound, reported)
      heelGap       — (global max row - min over columns of bottom-edge row) / bh;
                      how far the bottom edge lifts off the ground line
      edgeSlopeAbs  — |linear-fit slope of the bottom edge|, normalized by bh/bw
      bottomFill    — mask fill of the bottom 20% of the mask bbox
  - gate (same as T-113 batteries for comparability): mean one-vs-rest 5-fold
    logistic ROC-AUC >= 0.65 over bands with n >= 200; plus an ordinal check
    (Spearman of true band order vs predicted P(high)) reported for context.
    NO-GO = documented negative (honest gate), no schema/engine work ships.

Self-persistence (Colab VM is not trusted with results): eval uploads to
ml/artifacts/heel_band_eval.json via the GitHub contents API on success AND
crash; EVAL_B64 on stdout as tertiary.
"""
from __future__ import annotations

import base64
import json
import os
import re
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image

SEED = 20261219
MAX_PER_BAND = 500
MIN_PER_BAND = 200
MAX_NEGATIVES = 1500
MAX_ROWS_SEEN = 120000
SEG = 320
MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)
MIN_MASK_AREA_FRAC = 0.005

# Band vocab — ordered low -> high -> flat so "kitten heel" is not swallowed
# by the bare "heel" high-word. First match wins; retail names are plural
# (T-113 lesson: optional trailing 's' per word).
BAND_VOCAB: list[tuple[str, tuple[str, ...]]] = [
    ("low", ("kitten", "low heel", "low-heel")),
    ("high", ("heel", "pump", "stiletto", "slingback")),
    ("flat", ("flat", "ballet", "loafer", "sneaker", "trainer", "oxford", "derby", "moccasin")),
]
BAND_RX = [
    (cls, re.compile(r"\b(?:" + "|".join(re.escape(w) + r"s?" for w in words) + r")\b"))
    for cls, words in BAND_VOCAB
]
ORDINAL = {"flat": 0, "low": 1, "high": 2}


def pip_install() -> None:
    pkgs = ["-q", "onnxruntime", "scikit-learn", "scipy", "pillow", "numpy", "datasets"]
    print("pip " + " ".join(pkgs), flush=True)
    subprocess.run([sys.executable, "-m", "pip", "install", *pkgs], check=True)


def band_label(text: str) -> str | None:
    for cls, rx in BAND_RX:
        if rx.search(text):
            return cls
    return None


def is_shoe_category(category: str) -> bool:
    c = (category or "").lower()
    return "shoe" in c or "boot" in c or "footwear" in c


def mask_features(img: Image.Image, sess, in_name: str) -> dict | None:
    """u2netp mask (segment.ts parity) -> heel-geometry features, or None."""
    small = img.convert("RGB").resize((SEG, SEG), Image.BILINEAR)
    x = np.asarray(small, dtype=np.float32) / 255.0
    x = (x - MEAN) / STD
    x = x.transpose(2, 0, 1)[None]
    out = np.asarray(sess.run(None, {in_name: x})[0], dtype=np.float32).reshape(-1)
    if out.size != SEG * SEG:  # segment.ts parity: exact plane size
        return None
    raw = out.reshape(SEG, SEG)
    span = float(raw.max() - raw.min()) or 1.0
    norm = (raw - raw.min()) / span
    mask = norm > 0.5
    if mask.mean() < MIN_MASK_AREA_FRAC or mask.mean() > 0.95:
        return None  # segment.ts useMask window: nothing / whole frame

    # largest connected component (cleanMask's primary-component intent)
    from scipy import ndimage

    lab, n = ndimage.label(mask)
    if n == 0:
        return None
    sizes = ndimage.sum(mask, lab, range(1, n + 1))
    mask = lab == (int(np.argmax(sizes)) + 1)

    ys, xs = np.where(mask)
    minY, maxY = int(ys.min()), int(ys.max())
    minX, maxX = int(xs.min()), int(xs.max())
    bw, bh = maxX - minX + 1, maxY - minY + 1
    if bw < 8 or bh < 8:
        return None

    # bottom edge: lowest mask row per column
    bottom = np.full(bw, -1, dtype=int)
    for cx in range(bw):
        col = np.where(mask[:, minX + cx])[0]
        if len(col):
            bottom[cx] = int(col.max()) - minY
    valid = bottom >= 0
    if valid.sum() < 5:
        return None
    xs_v = np.arange(bw)[valid]
    y_v = bottom[valid]
    slope = float(np.polyfit(xs_v, y_v, 1)[0])  # dy/dx in bbox pixels

    return {
        "aspect": round(bh / bw, 4),
        "heelGap": round((bh - 1 - y_v.min()) / max(1, bh - 1), 4),
        "edgeSlopeAbs": round(abs(slope) * bw / bh, 4),
        "bottomFill": round(mask[bh - max(2, bh // 5):, :].sum() / max(1, mask[bh - max(2, bh // 5):, :].size), 4),
    }


def battery(name: str, classes: list[str], X: np.ndarray, y: np.ndarray) -> dict:
    from sklearn.linear_model import LogisticRegression
    from sklearn.metrics import roc_auc_score
    from sklearn.model_selection import StratifiedKFold

    report: dict = {"n_items": int(len(y)), "bands": {}}
    aucs = []
    for cls in classes:
        ybin = (y == cls).astype(int)
        n = int(ybin.sum())
        if n < MIN_PER_BAND or n == len(ybin):
            continue
        probs = np.zeros(len(ybin))
        skf = StratifiedKFold(5, shuffle=True, random_state=SEED)
        for tr, te in skf.split(X, ybin):
            lr = LogisticRegression(max_iter=2000, C=1.0)
            lr.fit(X[tr], ybin[tr])
            probs[te] = lr.predict_proba(X[te])[:, 1]
        auc = float(roc_auc_score(ybin, probs))
        report["bands"][cls] = {"n": n, "auc": round(auc, 4)}
        aucs.append(auc)
        print(f"[{name}] {cls:6s} n={n:4d} AUC={auc:.3f}", flush=True)
    mean_auc = float(np.mean(aucs)) if aucs else 0.0
    go = mean_auc >= 0.65 and len(aucs) > 0
    report["gate"] = {
        "mean_auc": round(mean_auc, 4),
        "verdict": "GO" if go else "NO-GO",
        "rule": "mean OvR AUC>=0.65 over bands with n>=200 (T-113 battery gate)",
    }
    return report


def ordinal_check(X: np.ndarray, y: np.ndarray) -> float | None:
    """Spearman of true band order vs P(high) on labeled items (context only)."""
    m = np.isin(y, ["flat", "low", "high"])
    if m.sum() < 100:
        return None
    from scipy.stats import spearmanr
    from sklearn.linear_model import LogisticRegression

    yhi = (y[m] == "high").astype(int)
    lr = LogisticRegression(max_iter=2000, C=1.0).fit(X[m], yhi)
    p = lr.predict_proba(X[m])[:, 1]
    order = [ORDINAL[v] for v in y[m].tolist()]
    return round(float(spearmanr(order, p)[0]), 4)


def upload_eval(blob: str, status: str = "complete") -> None:
    token = os.environ.get("GH_TOKEN")
    repo = os.environ.get("GH_REPO", "anaypurohit0907/StyleMe.ai")
    if not token:
        print("upload_eval: no GH_TOKEN — eval NOT persisted", flush=True)
        return
    import urllib.error

    url = f"https://api.github.com/repos/{repo}/contents/ml/artifacts/heel_band_eval.json"
    hdr = {"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json"}
    payload = {
        "message": f"ml: T-154 heel-band probe eval ({status})",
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
    print("T-154 heel-band probe (D16, T-113 dependency)", flush=True)
    pip_install()
    import onnxruntime as ort
    from datasets import load_dataset

    model = Path("/content/u2netp.onnx")
    if not model.exists():
        raise SystemExit("missing /content/u2netp.onnx — run `colab upload` first")
    sess = ort.InferenceSession(str(model), providers=["CPUExecutionProvider"])
    in_name = sess.get_inputs()[0].name
    print(f"u2netp ready ({model.stat().st_size/1e6:.1f} MB), input={in_name}", flush=True)

    dd = load_dataset("Marqo/polyvore", streaming=True)
    split = next(iter(dd)) if hasattr(dd, "keys") else None
    ds = dd[split] if split else dd
    print(f"Marqo/polyvore split: {split}", flush=True)

    bands = [c for c, _ in BAND_VOCAB]
    per: dict[str, int] = {c: 0 for c in bands}
    X, y = [], []
    n_neg = 0
    n_seen = n_shoe = n_mask_fail = 0
    n_embed = 0

    def full() -> bool:
        return all(per[c] >= MAX_PER_BAND for c in bands) and n_neg >= MAX_NEGATIVES

    for row in ds:
        n_seen += 1
        if n_seen > MAX_ROWS_SEEN or full():
            break
        if not is_shoe_category(str(row.get("category") or "")):
            continue
        n_shoe += 1
        text = " ".join(
            filter(None, [str(row.get(k) or "") for k in ("text", "title", "url_name", "description")])
        ).lower()
        cls = band_label(text)
        if cls:
            if per[cls] >= MAX_PER_BAND:
                continue
        else:
            if n_neg >= MAX_NEGATIVES:
                continue
        img = row.get("image")
        if img is None:
            continue
        feats = mask_features(img, sess, in_name)
        n_embed += 1
        if feats is None:
            n_mask_fail += 1
            continue
        X.append([feats["aspect"], feats["heelGap"], feats["edgeSlopeAbs"], feats["bottomFill"]])
        y.append(cls or "__none__")
        if cls:
            per[cls] += 1
        else:
            n_neg += 1
        if n_embed % 100 == 0:
            rate = n_embed / max(time.time() - t0, 1e-9)
            print(
                f"rows={n_seen} shoes={n_shoe} masked={n_embed} fails={n_mask_fail} "
                f"bands={per} neg={n_neg} {time.time()-t0:.0f}s",
                flush=True,
            )

    print(f"done: rows={n_seen} shoes={n_shoe} masked={n_embed} mask_fail={n_mask_fail}", flush=True)
    Xa = np.array(X, dtype=np.float32)
    ya = np.array(y)
    kept = [c for c in bands if per[c] >= MIN_PER_BAND]
    m = np.isin(ya, kept + ["__none__"])
    result: dict = {
        "probe": "heel_band (T-154 D16 signal gate)",
        "label_source": "Marqo/polyvore shoe-category retail text -> band vocab (low/high/flat; T-113 weak-label source)",
        "mask": "u2netp 320px (on-device parity: ImageNet norm, min-max, 0.5 threshold, largest CC)",
        "features": ["aspect", "heelGap", "edgeSlopeAbs", "bottomFill"],
        "elapsed_s": round(time.time() - t0, 1),
        "band_counts": {c: per[c] for c in bands},
        "negatives": n_neg,
        "shoe_rows_seen": n_shoe,
    }
    result["heel_band"] = battery("heel", kept, Xa[m], ya[m]) if kept else {
        "gate": {"verdict": "NO-GO", "rule": "no band reached MIN_PER_BAND=200 (label coverage)", "mean_auc": 0.0}
    }
    try:
        result["ordinal_spearman"] = ordinal_check(Xa, ya)
    except Exception as e:
        result["ordinal_spearman"] = None
        print(f"ordinal check failed: {e}", flush=True)
    if not kept:
        print("NO band reached the 200 floor — coverage-limited negative", flush=True)

    blob = json.dumps(result, indent=1)
    print(blob, flush=True)
    Path("/content/heel_band_eval.json").write_text(blob)
    upload_eval(blob, "complete")
    print("EVAL_B64:" + base64.b64encode(blob.encode()).decode(), flush=True)


if __name__ == "__main__":
    try:
        main()
    except Exception:
        import traceback

        rec = json.dumps(
            {
                "probe": "heel_band (T-154 D16 signal gate)",
                "error": traceback.format_exc(limit=5),
                "note": "probe crashed before eval completion; partial progress was printed to the client log",
            },
            indent=1,
        )
        print("PROBE-CRASH:\n" + rec, flush=True)
        upload_eval(rec, "crash")
        raise
