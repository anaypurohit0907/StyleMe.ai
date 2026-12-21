#!/usr/bin/env python3
"""
Style register + shoe class signal probe — T-113 Phase A honest gate.
Run on a fresh Colab T4 (no local ONNX per high-compute policy):

    colab run --gpu T4 --session viv-t113-register-probe \
      --env GH_TOKEN=$(gh auth token) --timeout 7200 \
      ml/experiments/register_probe.py --which both

Self-bootstrapping: pip deps, fetches the frozen MobileCLIP-S1 encoder from the
private `vision-v2` release (token auth), streams a capped subset of HF
`Marqo/polyvore` (item_ID/category/text/image — T-094 join), mines weak labels
from item text (Pod-2 retail-axis vocabularies, word-boundary first-match),
embeds once with the frozen encoder, and fits per-class one-vs-rest logistic
probes for BOTH dimensions in one pass.

Dimensions (T-109 P0 D1/D2):
  D1 style_register (7): workwear / street / athleisure / evening / boho /
     minimal / heritage — Polyvore text weak labels (~9.2% coverage, ~23k items)
  D2 shoe_class (8): sneaker / trainer / loafer / oxford-derby / boot / heel /
     sandal / slide — Polyvore text weak labels within category=shoes
     (~61.9% of shoe items, ~27.7k)

Gate (fabric-probe precedent, pattern/fit zero-signal lesson applies):
  GO per dimension -> mean one-vs-rest ROC-AUC >= 0.65 AND within-group lift
     > 0.03 (register: within-category; shoes: within heel-flat split as
     guard against the flat-vs-heel category proxy)
  NO-GO -> documented negative, no model ships.

`--which {both,register,shoe}` allows resuming one dimension if a session
dies. Prints the eval JSON + "EVAL_B64:<base64>" to stdout (session-death-safe);
writes ml/artifacts/probes_register_shoe_eval.json on the VM.

v1 post-mortem (2026-12-18): first CPU run (60k rows) got ZERO labels on both
batteries. Root cause: item text lives in the `text` field (row keys:
image/category/text/item_ID), not url_name/title/description as v1 read; and
retail product names are plural ("over-the-knee boots"), which v1's
singular-only \b regexes would have missed anyway. v2: `text` field first in
the join, optional trailing 's' per word, "footwear" category match,
MAX_ROWS_SEEN 120k (8 shoe classes need the extra stream at ~62% label rate).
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

SEED = 20261218
MAX_PER_CLASS = 700
MIN_PER_CLASS = 200
MAX_NEGATIVES = 3000
MAX_NEGATIVES_SHOE = 3000
MAX_ROWS_SEEN = 120000
SIZE = 256
MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)

# --- D1 style register: retail style-facet vocab (Pod-2 axis #1). Ordered:
# first match wins multi-label ties. Word boundaries (not substring) —
# "work" must not catch "workout", "sport" must not catch "sport coat".
REGISTER_VOCAB: list[tuple[str, tuple[str, ...]]] = [
    ("athleisure", ("athleisure", "activewear", "sportswear", "workout", "gym", "sporty", "athletic")),
    ("evening", ("evening", "formal", "cocktail", "party", "prom", "gala", "red carpet")),
    ("workwear", ("workwear", "office", "business", "professional", "tailored", "commuter")),
    ("street", ("streetwear", "street style", "street", "urban", "grunge", "edgy", "punk", "skater")),
    ("boho", ("boho", "bohemian", "hippie")),
    ("minimal", ("minimalist", "minimal", "capsule", "clean fit")),
    ("heritage", ("heritage", "vintage", "retro", "preppy", "college")),
]
def _vocab_rx(words: tuple[str, ...]) -> re.Pattern:
    # Optional trailing 's' per word/phrase: Polyvore item text is retail
    # product names, which are usually plural ("leather ankle boots",
    # "white sneakers"). \b alone would miss every plural.
    return re.compile(r"\b(?:" + "|".join(re.escape(w) + r"s?" for w in words) + r")\b")


REGISTER_RE = [(cls, _vocab_rx(words)) for cls, words in REGISTER_VOCAB]

# --- D2 shoe class: retail shoe-facet vocab (Pod-2 axis #2), applied only to
# shoe-category items. Ordered: first match wins.
SHOE_VOCAB: list[tuple[str, tuple[str, ...]]] = [
    ("boot", ("boot", "chelsea", "combat", "hiking", "snow")),
    ("oxford_derby", ("oxford", "derby", "brogue", "court shoe")),
    ("loafer", ("loafer", "slip on", "slip-on")),
    ("sneaker", ("sneaker", "high top", "high-top", "low top", "low-top")),
    ("trainer", ("trainer", "running", "jogger", "tennis", "athletic")),
    ("heel", ("heel", "pump", "stiletto", "slingback")),
    ("sandal", ("sandal", "wedge")),
    ("slide", ("slide", "flip flop", "flip-flop", "mule", "clog")),
]
SHOE_RE = [(cls, _vocab_rx(words)) for cls, words in SHOE_VOCAB]


def pip_install() -> None:
    pkgs = ["-q", "datasets", "onnxruntime-gpu", "scikit-learn", "pillow"]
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


def register_label(text: str) -> str | None:
    for cls, rx in REGISTER_RE:
        if rx.search(text):
            return cls
    return None


def shoe_label(text: str) -> str | None:
    for cls, rx in SHOE_RE:
        if rx.search(text):
            return cls
    return None


def is_shoe_category(category: str) -> bool:
    c = (category or "").lower()
    return "shoe" in c or "boot" in c or "footwear" in c


def probe_battery(
    name: str,
    classes: list[str],
    X: np.ndarray,
    y: np.ndarray,
    group: np.ndarray,
) -> dict:
    """One-vs-rest 5-fold logistic probes + AUC; within-group AUC guard."""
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
        # within-group guard: register -> within category; shoes -> within
        # flat-vs-heel family (proxy guard, fabric-probe precedent)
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
        "rule": "mean AUC>=0.65 AND within-group lift>0.03 (proxy guard, fabric-probe precedent)",
    }
    return report


def upload_eval(blob: str, status: str = "complete") -> None:
    """Persist the eval to GitHub — the ephemeral Colab VM cannot be trusted
    with the result: `colab run` RELEASES the VM on exit (v2's numbers died
    with it), and the client stdout can be SIGTERM'd at any time. GH_TOKEN
    rides the env (same as the encoder fetch). Contents API, base-sha re-read,
    one retry on 409 (swarm pushes concurrently to main)."""
    token = os.environ.get("GH_TOKEN")
    repo = os.environ.get("GH_REPO", "anaypurohit0907/StyleMe.ai")
    if not token:
        print("upload_eval: no GH_TOKEN — eval NOT persisted", flush=True)
        return
    import urllib.error

    url = f"https://api.github.com/repos/{repo}/contents/ml/artifacts/probes_register_shoe_eval.json"
    hdr = {"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json"}
    payload = {
        "message": f"ml: T-113 register+shoe probe eval ({status})",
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
    which = "both"
    global MAX_PER_CLASS, MAX_NEGATIVES, MAX_NEGATIVES_SHOE, MAX_ROWS_SEEN
    argv = sys.argv[1:]

    def arg(name: str, default: int) -> int:
        if name in argv:
            return int(argv[argv.index(name) + 1])
        return default

    if "--which" in argv:
        which = argv[argv.index("--which") + 1]
    # cap overrides for CPU fallback runs (fewer embeddings, shorter stream)
    MAX_PER_CLASS = arg("--max-per-class", MAX_PER_CLASS)
    MAX_NEGATIVES = arg("--max-negatives", MAX_NEGATIVES)
    MAX_NEGATIVES_SHOE = arg("--max-negatives", MAX_NEGATIVES_SHOE)
    MAX_ROWS_SEEN = arg("--max-rows", MAX_ROWS_SEEN)
    do_reg = which in ("both", "register")
    do_shoe = which in ("both", "shoe")
    print(f"T-113 register+shoe probe: which={which}", flush=True)

    pip_install()
    import onnxruntime as ort
    from datasets import load_dataset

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

    dd = load_dataset("Marqo/polyvore", streaming=True)
    split = next(iter(dd)) if hasattr(dd, "keys") else None
    ds = dd[split] if split else dd
    print(f"Marqo/polyvore split: {split}", flush=True)

    reg_classes = [c for c, _ in REGISTER_VOCAB]
    shoe_classes = [c for c, _ in SHOE_VOCAB]
    reg_per: dict[str, int] = {c: 0 for c in reg_classes}
    shoe_per: dict[str, int] = {c: 0 for c in shoe_classes}
    reg_feats, reg_y, reg_grp = [], [], []
    shoe_feats, shoe_y, shoe_grp = [], [], []
    n_reg_neg = n_shoe_neg = 0
    n_seen = n_embed = 0

    def reg_full() -> bool:
        return all(reg_per[c] >= MAX_PER_CLASS for c in reg_classes) and n_reg_neg >= MAX_NEGATIVES

    def shoe_full() -> bool:
        return all(shoe_per[c] >= MAX_PER_CLASS for c in shoe_classes) and n_shoe_neg >= MAX_NEGATIVES_SHOE

    for row in ds:
        n_seen += 1
        if n_seen > MAX_ROWS_SEEN:
            print("MAX_ROWS_SEEN hit", flush=True)
            break
        if (not do_reg or reg_full()) and (not do_shoe or shoe_full()):
            print("all active caps reached — early stop", flush=True)
            break
        text = " ".join(
            filter(None, [str(row.get(k) or "") for k in ("text", "title", "url_name", "description")])
        ).lower()
        category = str(row.get("category") or "")

        # decide per-battery retention (label from text only)
        reg_keep = shoe_keep = False
        reg_cls: str | None = None
        shoe_cls: str | None = None
        if do_reg and not reg_full():
            reg_cls = register_label(text)
            if reg_cls:
                if reg_per[reg_cls] < MAX_PER_CLASS:
                    reg_keep = True
            else:
                if n_reg_neg < MAX_NEGATIVES:
                    reg_keep = True
        if do_shoe and not shoe_full() and is_shoe_category(category):
            shoe_cls = shoe_label(text)
            if shoe_cls:
                if shoe_per[shoe_cls] < MAX_PER_CLASS:
                    shoe_keep = True
            else:
                if n_shoe_neg < MAX_NEGATIVES_SHOE:
                    shoe_keep = True

        if not reg_keep and not shoe_keep:
            continue

        img = row.get("image")
        if img is None:
            continue
        v = embed(img)
        n_embed += 1
        if reg_keep:
            reg_feats.append(v)
            reg_y.append(reg_cls or "__none__")
            reg_grp.append(category.lower() or "other")
            if reg_cls:
                reg_per[reg_cls] += 1
            else:
                n_reg_neg += 1
        if shoe_keep:
            shoe_feats.append(v)
            shoe_y.append(shoe_cls or "__none__")
            # flat-vs-heel family guard group
            fam = "heel" if shoe_cls in ("heel",) else "flat"
            shoe_grp.append(fam if shoe_cls else "other")
            if shoe_cls:
                shoe_per[shoe_cls] += 1
            else:
                n_shoe_neg += 1
        if n_embed % 250 == 0:
            print(
                f"seen={n_seen} embedded={n_embed} reg_pos={sum(reg_per.values())} reg_neg={n_reg_neg} "
                f"shoe_pos={sum(shoe_per.values())} shoe_neg={n_shoe_neg} {time.time()-t0:.0f}s",
                flush=True,
            )

    result: dict = {"which": which, "elapsed_s": round(time.time() - t0, 1)}
    if do_reg and reg_feats:
        Xr = np.stack(reg_feats)
        yr = np.array(reg_y)
        gr = np.array(reg_grp)
        kept = [c for c in reg_classes if reg_per[c] >= MIN_PER_CLASS]
        m = np.isin(yr, kept + ["__none__"])
        result["style_register"] = probe_battery("register", kept, Xr[m], yr[m], gr[m])
        result["style_register"]["class_counts"] = {c: reg_per[c] for c in reg_classes}
        result["style_register"]["negatives"] = int(n_reg_neg)
    if do_shoe and shoe_feats:
        Xs = np.stack(shoe_feats)
        ys = np.array(shoe_y)
        gs = np.array(shoe_grp)
        kept_s = [c for c in shoe_classes if shoe_per[c] >= MIN_PER_CLASS]
        m = np.isin(ys, kept_s + ["__none__"])
        result["shoe_class"] = probe_battery("shoe", kept_s, Xs[m], ys[m], gs[m])
        result["shoe_class"]["class_counts"] = {c: shoe_per[c] for c in shoe_classes}
        result["shoe_class"]["negatives"] = int(n_shoe_neg)
    result["rows_seen"] = int(n_seen)
    result["embeddings"] = int(n_embed)
    print("partial caps note: classes below MIN_PER_CLASS are excluded from the gate mean (weak-label coverage)", flush=True)

    blob = json.dumps(result, indent=1)
    print(blob, flush=True)
    out = Path("/content/probes_register_shoe_eval.json")
    out.write_text(blob)
    upload_eval(blob, "complete")
    print("EVAL_B64:" + base64.b64encode(blob.encode()).decode(), flush=True)


if __name__ == "__main__":
    try:
        main()
    except Exception:
        # Crash before eval completion: persist a record so the run is never
        # silently lost (the VM is released regardless).
        import traceback

        rec = json.dumps(
            {
                "which": sys.argv[-1] if len(sys.argv) > 1 else "both",
                "error": traceback.format_exc(limit=5),
                "note": "probe crashed before eval completion; partial progress was printed to the client log",
            },
            indent=1,
        )
        print("PROBE-CRASH:\n" + rec, flush=True)
        upload_eval(rec, "crash")
        raise
