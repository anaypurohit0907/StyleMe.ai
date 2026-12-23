#!/usr/bin/env python3
"""
T-160 — T-113/T-152 register-baseline adjudication: 2x2 encoder-config parity.

Coco's T-152 diagnostic (2026-12-19 09:10) reported a frozen full-pack register
battery of 0.8808 mean AUC / 0.2168 lift (open_clip torch) vs T-113 arm (b)
0.6051 / 0.002 (ONNX, device-parity config) on "T-113's exact labels/probe",
concluding (if confirmed) that T-113 arm (b) had a pipeline bug and register
was never encoder-bound.

Static audit found the 0.8808 not reproducible from in-repo tools (the T-152
script has no tar loader — it streams HF with its own GT-only rule table; the
full-pack check ran from an uncommitted /tmp script, artifact never landed).
BUT the pack itself IS T-113's: the "T-113 pack" (3,650 outfits / 16,275 crops;
evening 400, minimal 400, street 400, workwear 400, heritage 245, boho 179,
athleisure 126, neg 1500) matches T-113's eval exactly (3,345 battery items =
3,650 - boho 179 - athleisure 126, both below the 200 floor).

So: same pack (crops + labels), two encoder configs, and a 2x2 that isolates
runtime vs preprocessing:

    A = ONNX(vision-v2) + device preproc   [T-113 arm (b) = shipped app config]
    B = open_clip torch + open_clip preproc [Coco's config]
    C = ONNX(vision-v2) + open_clip preproc [preprocessing isolated]
    D = open_clip torch + device preproc    [runtime isolated]

Device preproc = apps/mobile/src/lib/onnx-tagger.ts exactly: RGB,
resize(256,256) BILINEAR, /255, ImageNet mean/std [0.485,0.456,0.406]/
[0.229,0.224,0.225]. Outfit embedding = L2-normalized mean of crop vectors.
Battery = T-113's probe_battery verbatim (5-fold OvR logistic, SEED 20261219,
MIN_PER_CLASS 200, within-slot-set guard >=30, sub>60).

Decision matrix:
  A~0.60, B~0.85+ : device config degrades the frozen encoder -> T-113 NO-GO was
                    a config artifact AND production tagging runs degraded (P0).
  A~B~0.85+       : T-113's 0.6051 came from its own pipeline -> NO-GO stands
                    for the shipped data path; rescope, not bug.
  A~B~0.60        : the 0.8808 was an artifact of the lost script/pack ->
                    T-113 NO-GO stands; diagnostic claim refuted.

Remote CPU Colab only:

    colab new --session viv-t160-config-parity
    colab upload -s viv-t160-config-parity /tmp/opencode/t160_pack.tar /content/t160_pack.tar
    colab exec -s viv-t160-config-parity --file <this file (local path)> --env GH_TOKEN=$(gh auth token) --timeout 14400

Artifact note: the 2x2 parity output was never persisted to
`ml/artifacts/register_config_parity.json` (superseded by
`ml/artifacts/register_baseline_check.json`, T-160 canonical). Do not regenerate.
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
TAR = Path("/content/t160_pack.tar")
OUT_DIR = Path("/content/t160_pack")
PARITY_N = 200


def pip_install() -> None:
    # torch: Colab images ship it; otherwise the CPU wheel
    try:
        import torch  # noqa: F401
    except ImportError:
        subprocess.run(
            [sys.executable, "-m", "pip", "install", "-q",
             "--index-url", "https://download.pytorch.org/whl/cpu", "torch"],
            check=True,
        )
    pkgs = ["-q", "onnxruntime", "scikit-learn", "pillow", "numpy", "open-clip-torch"]
    print("pip " + " ".join(pkgs), flush=True)
    subprocess.run([sys.executable, "-m", "pip", "install", *pkgs], check=True)


def fetch_encoder() -> Path:
    """Download styleme_vision_v2.zip from the private vision-v2 release (T-113 helper)."""
    token = os.environ.get("GH_TOKEN")
    repo = os.environ.get("GH_REPO", "anaypurohit0907/StyleMe.ai")
    out = Path("/content/mobileclip_s1_image.onnx")
    if out.exists():
        return out
    hdr = {"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json"}
    url = f"https://api.github.com/repos/{repo}/releases"
    rel = json.load(urllib.request.urlopen(urllib.request.Request(url, headers=hdr)))
    rid = next(r["id"] for r in rel if r["tag_name"] == "vision-v2")
    url = f"https://api.github.com/repos/{repo}/releases/{rid}/assets"
    assets = json.load(urllib.request.urlopen(urllib.request.Request(url, headers=hdr)))
    aid = next(a["id"] for a in assets if a["name"] == "styleme_vision_v2.zip")
    url = f"https://api.github.com/repos/{repo}/releases/assets/{aid}"
    req = urllib.request.urlopen(urllib.request.Request(url, headers={**hdr, "Accept": "application/octet-stream"}))
    zpath = Path("/content/styleme_vision_v2.zip")
    with req as r, open(zpath, "wb") as f:
        f.write(r.read())
    subprocess.run(["unzip", "-o", str(zpath), "mobileclip_s1_image.onnx", "-d", "/content/vision"], check=True)
    out.write_bytes(Path("/content/vision/mobileclip_s1_image.onnx").read_bytes())
    print(f"encoder ready: {out} ({out.stat().st_size/1e6:.0f} MB)", flush=True)
    return out


def probe_battery(name: str, classes: list[str], X: np.ndarray, y: np.ndarray, group: np.ndarray) -> dict:
    """T-113 arm (b) battery, verbatim."""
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
        "rule": "mean AUC>=0.65 AND within-group lift>0.03 (T-113 arm b gate)",
    }
    return report


def upload_eval(blob: str, status: str = "complete") -> None:
    """T-113 pattern: contents API, base-sha re-read, one 409 retry."""
    token = os.environ.get("GH_TOKEN")
    repo = os.environ.get("GH_REPO", "anaypurohit0907/StyleMe.ai")
    if not token:
        print("upload_eval: no GH_TOKEN — eval NOT persisted", flush=True)
        return
    import urllib.error

    url = f"https://api.github.com/repos/{repo}/contents/ml/artifacts/register_config_parity.json"
    hdr = {"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json"}
    payload = {
        "message": f"ml: T-160 register config-parity eval ({status})",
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
    print("T-160 register config-parity (T-113/T-152 adjudication)", flush=True)
    pip_install()
    import onnxruntime as ort
    import torch
    import open_clip

    if not TAR.exists():
        raise SystemExit("missing /content/t160_pack.tar — colab upload first")
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    with tarfile.open(TAR) as t:
        t.extractall(OUT_DIR, filter="data")
    labels = [json.loads(line) for line in (OUT_DIR / "labels.jsonl").read_text().splitlines() if line]
    n_crops_total = sum(len(o["crops"]) for o in labels)
    from collections import Counter

    dist = Counter(o["register"] or "__none__" for o in labels)
    print(f"pack: {len(labels)} outfits / {n_crops_total} crops  dist={dict(dist.most_common())}", flush=True)

    # --- encoders ---
    enc = fetch_encoder()
    sess = ort.InferenceSession(str(enc), providers=["CPUExecutionProvider"])
    in_name = sess.get_inputs()[0].name
    model, _, preprocess_b = open_clip.create_model_and_transforms("MobileCLIP-S1", pretrained="datacompdr")
    model.eval()
    visual = model.visual

    def preproc_a(img: Image.Image) -> np.ndarray:
        img = img.convert("RGB").resize((SIZE, SIZE), Image.BILINEAR)
        x = np.asarray(img, dtype=np.float32) / 255.0
        x = (x - MEAN) / STD
        return x.transpose(2, 0, 1)[None].astype(np.float32)

    def run_onnx(x: np.ndarray) -> np.ndarray:
        out = sess.run(None, {in_name: x})[0]
        v = np.asarray(out, dtype=np.float32).reshape(-1)
        if v.size != 512:
            raise RuntimeError(f"unexpected ONNX output size {v.size}")
        return v / (np.linalg.norm(v) + 1e-9)

    def run_torch_tensor(t: "torch.Tensor") -> np.ndarray:
        with torch.no_grad():
            v = visual(t.unsqueeze(0) if t.ndim == 3 else t).float().numpy().ravel()
        return v / (np.linalg.norm(v) + 1e-9)

    # --- preflight: verify all 4 cells on the first available crop (ONNX may have
    #     a static input size — cell C must degrade, not crash the run) ---
    cell_ok = {"A": True, "B": True, "C": True, "D": True}
    _pf = next((OUT_DIR / "crops" / o["crops"][0]) for o in labels if (OUT_DIR / "crops" / o["crops"][0]).exists())
    try:
        _img = Image.open(_pf)
        _xa = preproc_a(_img)
        run_onnx(_xa)
        run_torch_tensor(torch.from_numpy(_xa))
        run_torch_tensor(preprocess_b(_img.convert("RGB")))
    except Exception as e:
        print(f"preflight A/B/D failed: {e}", flush=True)
    try:
        _img = Image.open(_pf)
        run_onnx(np.asarray(preprocess_b(_img.convert("RGB")), dtype=np.float32))
    except Exception as e:
        cell_ok["C"] = False
        print(f"preflight: cell C disabled (ONNX rejects open_clip preproc shape): {e}", flush=True)
    print(f"preflight ok: A/B/D + C={cell_ok['C']}", flush=True)

    # --- encode the pack under all 4 cells (A = reference; parity on first PARITY_N crops) ---
    feats = {k: [] for k in "ABCD"}
    parity = {"AD": [], "AC": [], "AB": []}
    ys: list[str] = []
    groups: list[str] = []
    n_crops = n_skip = 0
    for i, o in enumerate(labels):
        vecs = {k: [] for k in "ABCD"}
        for c in o["crops"]:
            p = OUT_DIR / "crops" / c
            if not p.exists():
                n_skip += 1
                continue
            try:
                img = Image.open(p)
                xa = preproc_a(img)                    # device tensor (1,3,256,256)
                a = run_onnx(xa)                       # A: ONNX + device preproc
                tb = preprocess_b(img.convert("RGB"))  # open_clip tensor (3,H,W)
                b = run_torch_tensor(tb)               # B: torch + open_clip preproc
                cv = run_onnx(np.asarray(tb, dtype=np.float32)) if cell_ok["C"] else None
                d = run_torch_tensor(torch.from_numpy(xa))       # D: torch + device preproc
            except Exception as e:
                n_skip += 1
                print(f"embed fail {c}: {e}", flush=True)
                continue
            n_crops += 1
            for k, v in (("A", a), ("B", b), ("C", cv), ("D", d)):
                if v is not None:
                    vecs[k].append(v)
            if n_crops <= PARITY_N:
                for key, v in (("AD", d), ("AC", cv), ("AB", b)):
                    if v is not None:
                        parity[key].append(float(np.dot(a, v)))
        if not vecs["A"]:
            continue
        for k in "ABCD":
            if not vecs[k]:
                continue
            v = np.mean(np.stack(vecs[k]), axis=0)
            feats[k].append(v / (np.linalg.norm(v) + 1e-9))
        ys.append(o["register"] or "__none__")
        groups.append("|".join(o.get("slots") or []) or "other")
        if (i + 1) % 250 == 0:
            rate = (i + 1) / max(time.time() - t0, 1e-9)
            print(
                f"outfits={i+1}/{len(labels)} crops={n_crops} skipped={n_skip} "
                f"eta={((len(labels)-i-1)/rate)/60:.0f}min {time.time()-t0:.0f}s",
                flush=True,
            )

    print(f"embedded {len(feats['A'])} outfits from {n_crops} crops ({n_skip} skipped)", flush=True)
    y = np.array(ys)
    g = np.array(groups)
    classes = sorted(set(y.tolist()) - {"__none__"})
    print("classes:", {c: int((y == c).sum()) for c in classes}, flush=True)

    cell_desc = {
        "A": "ONNX(vision-v2) + device preproc [T-113 arm b / shipped app]",
        "B": "open_clip torch + open_clip preproc [Coco T-152 config]",
        "C": "ONNX(vision-v2) + open_clip preproc [preprocessing isolated]",
        "D": "open_clip torch + device preproc [runtime isolated]",
    }
    result: dict = {
        "probe": "register_config_parity (T-160: T-113 arm b vs T-152 baseline adjudication)",
        "pack": {
            "outfits": int(len(ys)),
            "crops": int(n_crops_total),
            "embedded_crops": int(n_crops),
            "skipped": int(n_skip),
            "class_counts": {c: int((y == c).sum()) for c in classes},
            "negatives": int((y == "__none__").sum()),
            "note": "must match T-113: 3650 outfits / 16275 crops / evening 400, minimal 400, street 400, "
                    "workwear 400, heritage 245, boho 179, athleisure 126, neg 1500",
        },
        "parity_cosine_first_200_crops": {
            "A_D (runtime only)": round(float(np.mean(parity["AD"])), 6) if parity["AD"] else None,
            "A_C (preprocessing only)": round(float(np.mean(parity["AC"])), 6) if parity["AC"] else None,
            "A_B (joint)": round(float(np.mean(parity["AB"])), 6) if parity["AB"] else None,
            "n": len(parity["AD"]),
            "note": "cosine of per-crop unit vectors; A = ONNX+device preproc reference",
        },
        "cells_disabled": [k for k in "ABCD" if not cell_ok[k]],
        "elapsed_s": round(time.time() - t0, 1),
        "cells": {},
    }
    kept = [c for c in classes if int((y == c).sum()) >= MIN_PER_CLASS]
    m = np.isin(y, kept + ["__none__"])
    for k in "ABCD":
        if not feats[k]:
            result["cells"][k] = {"config": cell_desc[k], "status": "disabled (preflight)"}
            continue
        X = np.stack(feats[k])[m]
        bat = probe_battery(f"cell-{k}", kept, X, y[m], g[m])
        bat["config"] = cell_desc[k]
        result["cells"][k] = bat
        print(f"cell {k} gate: {bat['gate']}", flush=True)

    ga = result["cells"]["A"]["gate"]
    gb = result["cells"]["B"]["gate"]
    if ga["mean_auc_overall"] < 0.70 and gb["mean_auc_overall"] >= 0.80:
        result["adjudication"] = (
            "A(sub-gate) vs B(gate-pass): the shipped ONNX+device-preproc config degrades the frozen "
            "encoder on register — T-113 arm (b) NO-GO was a config artifact; production on-device "
            "tagging runs the degraded config. P0 app finding; register was NOT encoder-bound."
        )
    elif ga["mean_auc_overall"] >= 0.80 and gb["mean_auc_overall"] >= 0.80:
        result["adjudication"] = (
            "Both configs gate-pass on the T-113 pack: T-113's 0.6051 came from its own pipeline state "
            "(labels/crops as embedded in the original run) — the pack alone does not reproduce it. "
            "T-113 NO-GO stands for the shipped data path; rescope opportunity, not a T-113 bug."
        )
    elif ga["mean_auc_overall"] < 0.70 and gb["mean_auc_overall"] < 0.70:
        result["adjudication"] = (
            "Both configs sub-gate on the T-113 pack: the T-152 0.8808 was an artifact of its own "
            "pipeline (HF-stream pack + GT-only rule table) — T-113 NO-GO stands; diagnostic claim refuted."
        )
    else:
        result["adjudication"] = (
            f"Intermediate: A={ga['mean_auc_overall']} B={gb['mean_auc_overall']} — inspect parity cosines "
            "and per-class table before ruling."
        )
    print("ADJUDICATION: " + result["adjudication"], flush=True)

    blob = json.dumps(result, indent=1)
    print(blob, flush=True)
    Path("/content/register_config_parity.json").write_text(blob)
    upload_eval(blob, "complete")
    print("EVAL_B64:" + base64.b64encode(blob.encode()).decode(), flush=True)


if __name__ == "__main__":
    try:
        main()
    except Exception:
        import traceback

        rec = json.dumps(
            {
                "probe": "register_config_parity (T-160)",
                "error": traceback.format_exc(limit=5),
                "note": "crashed before eval completion; partial progress was printed to the client log",
            },
            indent=1,
        )
        print("PROBE-CRASH:\n" + rec, flush=True)
        upload_eval(rec, "crash")
        raise
