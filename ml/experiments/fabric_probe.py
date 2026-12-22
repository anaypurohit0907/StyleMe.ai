#!/usr/bin/env python3
"""
Fabric signal probe — T-107 Phase A honest gate.
Run on a fresh Colab T4 (no local ONNX per high-compute policy):

    colab run --gpu T4 --session wren-t107-fabric-probe \
      --env GH_TOKEN=$(gh auth token) --timeout 3600 \
      ml/experiments/fabric_probe.py

Self-bootstrapping: pip deps, fetches the frozen MobileCLIP-S1 encoder from the
private `vision-v2` release (token auth), streams a capped labeled subset of HF
`Marqo/polyvore` (item_ID/category/text/image — T-094 join), mines fabric
keywords from item text, embeds with the frozen encoder, and fits per-class
one-vs-rest logistic probes.

Gate (pattern/fit zero-signal lesson applies — fabric may carry nothing):
  GO   -> mean one-vs-rest ROC-AUC >= 0.65 AND within-slot lift > 0.03
          (slot-proxy guard: leather is over-represented in shoes/bags, so
          within-slot separation is reported separately)
  NO-GO -> documented negative, no model ships.

Prints the eval JSON + "EVAL_B64:<base64>" to stdout (session-death-safe);
writes ml/artifacts/probes_fabric_eval.json on the VM.

T-192 floor eval mode (FABRIC_FLOOR_EVAL=1): same embedding selection as
T-188, then applies the SHIPPED probe weights (fetched from
ml/artifacts/probes_fabric_final_probe.json) and reports softmax-confidence
histogram + pass-rate at floors 0.5/0.6/0.7/0.75/0.8/0.9 overall, per class,
and on __none__ rows + accuracy on the passing subset; uploads
ml/artifacts/fabric_probe_floor_eval.json. No retrain.

T-188 export mode (FABRIC_EXPORT=1): after the same 5-fold gate, fits the
FINAL multinomial logistic probe on the full kept labeled set (no holdout;
the 5-fold AUC remains the generalization gate, abort if it drops >0.05 vs
T-174's 0.9477), writes the shipped-format `fabric` group
{labels, W label-major, b, acc, n} + per-class accuracy/macro report, and
uploads `probes_fabric_final_eval.json` + `probes_fabric_final_probe.json` to
ml/artifacts via the GitHub contents API.
"""
from __future__ import annotations

import base64
import io
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image

SEED = 20261218
T174_BASELINE_AUC = 0.9477
EXPORT = os.environ.get("FABRIC_EXPORT") == "1"
FLOOR_EVAL = os.environ.get("FABRIC_FLOOR_EVAL") == "1"
MAX_PER_CLASS = 700
MIN_PER_CLASS = 200
MAX_NEGATIVES = 3000
MAX_ROWS_SEEN = 45000
SIZE = 256
MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)

# Ordered: first match wins multi-label ties ("wool coat" -> wool).
FABRIC_CLASSES = [
    "leather", "denim", "silk", "wool", "cotton", "suede",
    "knit", "lace", "velvet", "linen", "chiffon", "canvas",
]
SLOT_HINTS = {
    "shoe": "shoes", "boot": "shoes", "sneaker": "shoes", "sandal": "shoes",
    "bag": "accessory", "handbag": "accessory", "purse": "accessory",
    "jewel": "accessory", "necklace": "accessory", "earring": "accessory",
    "sunglass": "accessory", "watch": "accessory", "belt": "accessory",
    "top": "top", "shirt": "top", "tee": "top", "blouse": "top",
    "sweater": "top", "sweatshirt": "top", "hoodie": "top", "cardigan": "top",
    "dress": "dress", "gown": "dress",
    "pant": "bottom", "jean": "bottom", "trouser": "bottom",
    "legging": "bottom", "skirt": "bottom", "short": "bottom",
    "coat": "outerwear", "jacket": "outerwear", "blazer": "outerwear",
    "parka": "outerwear", "trench": "outerwear",
}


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


def upload_artifact(name: str, blob: bytes) -> None:
    """Upload a file to ml/artifacts via GitHub contents API (T-113 pattern)."""
    token = os.environ.get("GH_TOKEN")
    repo = os.environ.get("GH_REPO", "anaypurohit0907/StyleMe.ai")
    if not token:
        print(f"upload {name}: no GH_TOKEN — NOT persisted", flush=True)
        return
    url = f"https://api.github.com/repos/{repo}/contents/ml/artifacts/{name}"
    hdr = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
    payload = {
        "message": f"ml: T-188 fabric probe export ({name})",
        "content": base64.b64encode(blob).decode(),
    }
    try:
        meta = json.load(urllib.request.urlopen(urllib.request.Request(url, headers=hdr)))
        payload["sha"] = meta["sha"]
    except urllib.error.HTTPError as e:
        if e.code != 404:
            print(f"upload {name}: base read failed ({e.code})", flush=True)
            return
    for attempt in (1, 2):
        req = urllib.request.Request(url, data=json.dumps(payload).encode(), headers=hdr, method="PUT")
        try:
            json.load(urllib.request.urlopen(req))
            print(f"UPLOADED {name}", flush=True)
            return
        except urllib.error.HTTPError as e:
            if e.code == 409 and attempt == 1:
                try:
                    meta = json.load(urllib.request.urlopen(urllib.request.Request(url, headers=hdr)))
                    payload["sha"] = meta["sha"]
                    continue
                except Exception:
                    pass
            print(f"upload {name} failed ({e.code}): {e.read()[:200]!r}", flush=True)


def fetch_repo_file(name: str) -> bytes:
    """Read ml/artifacts/<name> from GitHub (token-authenticated)."""
    token = os.environ.get("GH_TOKEN")
    repo = os.environ.get("GH_REPO", "anaypurohit0907/StyleMe.ai")
    url = f"https://api.github.com/repos/{repo}/contents/ml/artifacts/{name}"
    hdr = {"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json"}
    meta = json.load(urllib.request.urlopen(urllib.request.Request(url, headers=hdr)))
    return base64.b64decode(meta["content"])


def slot_of(category: str) -> str:
    c = (category or "").lower()
    for k, v in SLOT_HINTS.items():
        if k in c:
            return v
    return "other"


def main() -> None:
    t0 = time.time()
    pip_install()
    import onnxruntime as ort
    from datasets import load_dataset
    from sklearn.linear_model import LogisticRegression
    from sklearn.metrics import roc_auc_score
    from sklearn.model_selection import StratifiedKFold

    enc = fetch_encoder()
    sess = ort.InferenceSession(
        str(enc), providers=["CUDAExecutionProvider", "CPUExecutionProvider"]
    )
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

    per_class: dict[str, int] = {c: 0 for c in FABRIC_CLASSES}
    feats: list[np.ndarray] = []
    labels: list[str] = []
    slots: list[str] = []
    n_neg = 0
    n_seen = 0
    for row in ds:
        n_seen += 1
        if n_seen > MAX_ROWS_SEEN:
            break
        text = " ".join(filter(None, [str(row.get(k) or "") for k in ("title", "text")])).lower()
        label = next((c for c in FABRIC_CLASSES if c in text), None)
        if label:
            if per_class[label] >= MAX_PER_CLASS:
                continue
            per_class[label] += 1
        else:
            if n_neg >= MAX_NEGATIVES:
                continue
            n_neg += 1
            label = "__none__"
        img = row.get("image")
        if img is None:
            continue
        feats.append(embed(img))
        labels.append(label)
        slots.append(slot_of(str(row.get("category") or "")))
        if len(feats) % 250 == 0:
            print(f"seen={n_seen} embedded={len(feats)} {time.time()-t0:.0f}s", flush=True)

    keep = [c for c in FABRIC_CLASSES if per_class[c] >= MIN_PER_CLASS]
    X = np.stack(feats)
    y_arr, slot_arr = np.array(labels), np.array(slots)
    m = np.isin(y_arr, keep + ["__none__"])
    X, y_arr, slot_arr = X[m], y_arr[m], slot_arr[m]
    print(f"embeddings {X.shape}, classes kept: {keep}", flush=True)

    if FLOOR_EVAL:
        # T-192: apply the shipped probe weights to the exact T-188 embedding
        # set and measure the 0.75 softmax floor's coverage/precision trade.
        probe_blob = fetch_repo_file("probes_fabric_final_probe.json")
        probe = json.loads(probe_blob)["fabric"]
        labels = [str(c) for c in probe["labels"]]
        W = np.asarray(probe["W"], dtype=np.float32)
        b = np.asarray(probe["b"], dtype=np.float32)
        logits = X @ W.T + b
        mx = logits.max(axis=1, keepdims=True)
        exps = np.exp(logits - mx)
        probs = exps / exps.sum(axis=1, keepdims=True)
        conf = probs.max(axis=1)
        pred = np.asarray(labels)[probs.argmax(axis=1)]
        labeled = y_arr != "__none__"
        floors = [0.5, 0.6, 0.7, 0.75, 0.8, 0.9]
        pass_rates = {}
        for fl in floors:
            pm = conf >= fl
            pass_rates[str(fl)] = {
                "overall": round(float(pm.mean()), 4),
                "labeled": round(float(pm[labeled].mean()), 4),
                "none": round(float(pm[~labeled].mean()), 4) if (~labeled).any() else None,
            }
        floor = 0.75
        pm = conf >= floor
        acc_labeled_all = float((pred[labeled] == y_arr[labeled]).mean())
        pass_labeled = pm & labeled
        acc_labeled_pass = (
            float((pred[pass_labeled] == y_arr[pass_labeled]).mean()) if pass_labeled.any() else None
        )
        per_class = {}
        for cls in keep:
            cm = y_arr == cls
            cmp = cm & pm
            per_class[cls] = {
                "n": int(cm.sum()),
                "pass_n": int(cmp.sum()),
                "pass_rate": round(float(pm[cm].mean()), 4) if cm.any() else None,
                "accuracy_all": round(float((pred[cm] == cls).mean()), 4) if cm.any() else None,
                "accuracy_passing": round(float((pred[cmp] == cls).mean()), 4) if cmp.any() else None,
            }
        none_mask = ~labeled
        bins = [0.0, 0.3, 0.5, 0.6, 0.7, 0.75, 0.8, 0.9, 1.0001]
        def hist(mask):
            h = np.histogram(conf[mask], bins=bins)[0]
            return {f"{bins[i]:.2f}-{bins[i+1]:.2f}": int(h[i]) for i in range(len(h))}
        floor_report = {
            "task": "T-192 fabric probe floor evaluation",
            "probe": "ml/artifacts/probes_fabric_final_probe.json",
            "n": int(len(y_arr)),
            "n_labeled": int(labeled.sum()),
            "n_none": int(none_mask.sum()),
            "floor": floor,
            "pass_rate_at_floors": pass_rates,
            "labeled": {
                "accuracy_all": round(acc_labeled_all, 4),
                "pass_n": int(pass_labeled.sum()),
                "pass_rate": round(float(pm[labeled].mean()), 4),
                "accuracy_passing": round(acc_labeled_pass, 4) if acc_labeled_pass is not None else None,
                "per_class": per_class,
                "confidence_histogram": hist(labeled),
            },
            "none": {
                "pass_n": int((pm & none_mask).sum()),
                "pass_rate": round(float(pm[none_mask].mean()), 4) if none_mask.any() else None,
                "predicted_when_passing": {
                    k: int(v) for k, v in zip(*np.unique(pred[pm & none_mask], return_counts=True))
                } if (pm & none_mask).any() else {},
                "confidence_histogram": hist(none_mask),
            },
            "note": "T-188 final-fit embedding selection (same seed/caps/stream as T-174/T-188); shipped probe weights; softmax confidence = max class prob; accuracy_passing is precision on rows clearing the floor.",
        }
        fblob = json.dumps(floor_report, indent=1)
        print(fblob, flush=True)
        Path("/content/fabric_probe_floor_eval.json").write_text(fblob)
        upload_artifact("fabric_probe_floor_eval.json", fblob.encode())
        print("EVAL_B64:" + base64.b64encode(fblob.encode()).decode(), flush=True)
        return

    report: dict = {"n_items": int(len(y_arr)), "class_counts": per_class, "classes": {}}
    aucs, within_lifts = [], []
    for cls in keep:
        ybin = (y_arr == cls).astype(int)
        if ybin.sum() < MIN_PER_CLASS or ybin.sum() == len(ybin):
            continue
        probs = np.zeros(len(ybin))
        skf = StratifiedKFold(5, shuffle=True, random_state=SEED)
        for tr, te in skf.split(X, ybin):
            lr = LogisticRegression(max_iter=2000, C=1.0)
            lr.fit(X[tr], ybin[tr])
            probs[te] = lr.predict_proba(X[te])[:, 1]
        auc_all = float(roc_auc_score(ybin, probs))
        ok_slots = [
            s for s in set(slot_arr.tolist())
            if s != "other" and ((slot_arr == s) & (y_arr == cls)).sum() >= 30
        ]
        sub = np.isin(slot_arr, ok_slots)
        auc_slot = (
            float(roc_auc_score(ybin[sub], probs[sub]))
            if sub.sum() > 60 and 0 < ybin[sub].sum() < sub.sum()
            else None
        )
        report["classes"][cls] = {
            "n": int(ybin.sum()),
            "auc_overall": round(auc_all, 4),
            "auc_within_slot": round(auc_slot, 4) if auc_slot else None,
        }
        aucs.append(auc_all)
        if auc_slot:
            within_lifts.append(auc_slot - 0.5)
        print(f"{cls:10s} n={ybin.sum():4d} AUC={auc_all:.3f} within-slot={auc_slot}", flush=True)

    mean_auc = float(np.mean(aucs)) if aucs else 0.0
    mean_lift = float(np.mean(within_lifts)) if within_lifts else 0.0
    go = mean_auc >= 0.65 and mean_lift > 0.03
    report["gate"] = {
        "mean_auc_overall": round(mean_auc, 4),
        "mean_within_slot_lift": round(mean_lift, 4),
        "verdict": "GO" if go else "NO-GO",
        "rule": "mean AUC>=0.65 AND within-slot lift>0.03 (slot-proxy guard)",
        "elapsed_s": round(time.time() - t0, 1),
    }
    if EXPORT:
        # T-188: final full-data multinomial probe (shipped format: W label-major).
        # The 5-fold gate above is the generalization check; abort on a >0.05 drop
        # vs T-174's baseline before exporting anything.
        drop = T174_BASELINE_AUC - mean_auc
        export_gate = {
            "baseline_auc_t174": T174_BASELINE_AUC,
            "observed_mean_auc": round(mean_auc, 4),
            "drop": round(drop, 4),
            "max_allowed_drop": 0.05,
            "allowed": bool(go and drop <= 0.05),
        }
        report["export_gate"] = export_gate
        if export_gate["allowed"]:
            mask = np.isin(y_arr, keep)
            Xk, yk = X[mask], y_arr[mask]
            final_clf = LogisticRegression(max_iter=3000, C=1.0).fit(Xk, yk)
            pred = final_clf.predict(Xk)
            labels_out = [str(c) for c in final_clf.classes_]
            per_class_acc = {}
            for cls in labels_out:
                cm = yk == cls
                per_class_acc[cls] = {
                    "n": int(cm.sum()),
                    "accuracy": round(float((pred[cm] == cls).mean()), 4) if cm.sum() else None,
                }
            macro_acc = float(np.mean([v["accuracy"] for v in per_class_acc.values() if v["accuracy"] is not None]))
            report["final_fit"] = {
                "model": "multinomial_logistic_full_data",
                "n": int(len(yk)),
                "classes": per_class_acc,
                "macro_accuracy": round(macro_acc, 4),
                "note": "full-data fit (no holdout) — T-174 5-fold AUC is the generalization gate; acc is resubstitution accuracy",
            }
            probe_group = {
                "labels": labels_out,
                "W": np.round(np.asarray(final_clf.coef_, dtype=np.float32), 5).tolist(),
                "b": np.round(np.asarray(final_clf.intercept_, dtype=np.float32), 5).tolist(),
                "acc": round(macro_acc, 3),
                "n": int(len(yk)),
            }
            probe_blob = json.dumps({"fabric": probe_group}, indent=1)
            Path("/content/probes_fabric_final_probe.json").write_text(probe_blob)
            print("PROBE_B64:" + base64.b64encode(probe_blob.encode()).decode(), flush=True)
        else:
            report["final_fit"] = {"skipped": "export gate failed (5-fold AUC drop > 0.05 or NO-GO)"}
    blob = json.dumps(report, indent=1)
    print(blob, flush=True)
    out = Path("/content/probes_fabric_eval.json")
    out.write_text(blob)
    if EXPORT:
        upload_artifact("probes_fabric_final_eval.json", blob.encode())
        if report.get("export_gate", {}).get("allowed") and Path("/content/probes_fabric_final_probe.json").exists():
            upload_artifact("probes_fabric_final_probe.json", Path("/content/probes_fabric_final_probe.json").read_bytes())
    print("EVAL_B64:" + base64.b64encode(blob.encode()).decode(), flush=True)


if __name__ == "__main__":
    main()
