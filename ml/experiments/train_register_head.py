#!/usr/bin/env python3
"""T-160 — train the pure-TS style-register head on frozen MobileCLIP-S1
outfit embeddings (512-d, L2-normalized mean of raw-0..1 ONNX crop embeddings).

Input: /content/register_embeddings_openclip.npz produced by
`register_baseline_check.py` (full T-113 prep pack, correct open_clip
preprocess contract: raw 0..1, bilinear shortest-edge Resize + CenterCrop 256).

Model: one-vs-rest logistic regression per register class (C=1.0, sklearn),
same probe as the T-113 battery. Exports weights + intercepts + 5-fold
held-out battery (mean AUC >= 0.65, within-slot-set lift > 0.03) to
`ml/artifacts/register_head.json` (uploaded via GitHub contents API when
GH_TOKEN is set) and prints EVAL_B64 as a crash-catcher.
"""
from __future__ import annotations

import argparse
import base64
import json
import os
import time
import urllib.error
import urllib.request
from pathlib import Path

import numpy as np

SEED = 20261219
MIN_PER_CLASS = 200


def log(msg: str) -> None:
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)


def probe_battery(classes: list[str], X: np.ndarray, y: np.ndarray, group: np.ndarray) -> dict:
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
        log(f"[head] {cls:13s} n={n:4d} AUC={auc_all:.3f} within-group={auc_grp}")
    mean_auc = float(np.mean(aucs)) if aucs else 0.0
    mean_lift = float(np.mean(lifts)) if lifts else 0.0
    go = mean_auc >= 0.65 and mean_lift > 0.03
    report["gate"] = {
        "mean_auc_overall": round(mean_auc, 4),
        "mean_within_group_lift": round(mean_lift, 4),
        "verdict": "GO" if go else "NO-GO",
        "rule": "mean AUC>=0.65 AND within-group lift>0.03 (T-113 battery; guard = within slot-set)",
    }
    return report


def upload_artifact(blob: str, path: str = "ml/artifacts/register_head.json") -> None:
    token = os.environ.get("GH_TOKEN")
    repo = os.environ.get("GH_REPO", "anaypurohit0907/StyleMe.ai")
    if not token:
        log("no GH_TOKEN — artifact not uploaded")
        return
    url = f"https://api.github.com/repos/{repo}/contents/{path}"
    hdr = {"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json"}
    payload = {
        "message": "ml: T-160 pure-TS register head (frozen MobileCLIP-S1, raw-0..1 contract)",
        "content": base64.b64encode(blob.encode()).decode(),
    }
    try:
        meta = json.load(urllib.request.urlopen(urllib.request.Request(url, headers=hdr)))
        payload["sha"] = meta["sha"]
    except urllib.error.HTTPError as e:
        if e.code != 404:
            log(f"artifact base read failed {e.code}")
            return
    for attempt in (1, 2):
        req = urllib.request.Request(
            url, data=json.dumps(payload).encode(),
            headers={**hdr, "Content-Type": "application/json"}, method="PUT",
        )
        try:
            json.load(urllib.request.urlopen(req))
            log("artifact uploaded")
            return
        except urllib.error.HTTPError as e:
            if e.code == 409 and attempt == 1:
                try:
                    payload["sha"] = json.load(urllib.request.urlopen(urllib.request.Request(url, headers=hdr)))["sha"]
                    continue
                except Exception:
                    pass
            log(f"artifact upload failed {e.code}: {e.read()[:200]!r}")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--emb", default="/content/register_embeddings_openclip.npz")
    ap.add_argument("--out", default="/content/register_head.json")
    ap.add_argument("--no-upload", action="store_true", default=os.environ.get("NO_UPLOAD", "").lower() in ("1", "true", "yes"))
    args, _ = ap.parse_known_args()
    t0 = time.time()
    data = np.load(args.emb, allow_pickle=True)
    X = data["X"].astype(np.float64)
    y = data["y"].astype(str)
    groups = data["groups"].astype(str)
    classes = sorted(set(y.tolist()) - {"__none__"})
    log(f"embeddings: {X.shape}, classes={classes}, none={int((y == '__none__').sum())}")

    from sklearn.linear_model import LogisticRegression
    from sklearn.metrics import roc_auc_score
    from sklearn.model_selection import StratifiedKFold

    battery = probe_battery(classes, X, y, groups)

    # Final weights: one-vs-rest logistic per class over all rows (unlabeled
    # __none__ rows are negatives, matching the battery probe's negative pool).
    weights, intercepts = [], []
    for cls in classes:
        ybin = (y == cls).astype(int)
        lr = LogisticRegression(max_iter=2000, C=1.0)
        lr.fit(X, ybin)
        weights.append([round(float(v), 7) for v in lr.coef_[0]])
        intercepts.append(round(float(lr.intercept_[0]), 7))
        log(f"fit {cls}: n={int(ybin.sum())} b={intercepts[-1]:.4f}")

    # Top-1 argmax accuracy (5-fold) over the labeled classes — app read.
    probs_all = np.zeros((len(y), len(classes)))
    skf = StratifiedKFold(5, shuffle=True, random_state=SEED)
    labeled = y != "__none__"
    idx = np.where(labeled)[0]
    y_idx = np.array([classes.index(v) for v in y[idx]])
    for tr, te in skf.split(X[idx], y_idx):
        tr_i, te_i = idx[tr], idx[te]
        for ci, cls in enumerate(classes):
            ybin = (y == cls).astype(int)
            lr = LogisticRegression(max_iter=2000, C=1.0)
            lr.fit(X[tr_i], ybin[tr_i])
            probs_all[te_i, ci] = lr.predict_proba(X[te_i])[:, 1]
    pred = probs_all[idx].argmax(axis=1)
    top1 = float((pred == y_idx).mean())
    log(f"top-1 argmax acc (labeled rows, 5-fold) = {top1:.4f}")

    result = {
        "task": "T-160 pure-TS style-register head (frozen MobileCLIP-S1)",
        "input": "L2-normalized mean of 512-d outfit item embeddings (raw-0..1 open_clip contract)",
        "seed": SEED,
        "n_outfits": int(len(y)),
        "classes": classes,
        "weights": weights,
        "intercepts": intercepts,
        "battery": battery,
        "top1_argmax_acc_cv": round(top1, 4),
        "provenance": {
            "embeddings": "register_embeddings_openclip.npz from register_baseline_check.py",
            "pack": "T-113 fpi_register prep pack (3650 outfits / 16275 crops)",
            "preprocess": "open_clip MobileCLIP-S1 preprocess: raw 0..1, bilinear shortest-edge Resize + CenterCrop 256",
            "model": "per-class one-vs-rest LogisticRegression(C=1.0, max_iter=2000)",
        },
        "elapsed_s": round(time.time() - t0, 1),
    }
    blob = json.dumps(result, indent=1)
    Path(args.out).write_text(blob)
    log(json.dumps({"gate": battery["gate"], "top1": result["top1_argmax_acc_cv"], "classes": classes}))
    if not args.no_upload:
        upload_artifact(blob)
    log("EVAL_B64:" + base64.b64encode(blob.encode()).decode())


if __name__ == "__main__":
    main()
