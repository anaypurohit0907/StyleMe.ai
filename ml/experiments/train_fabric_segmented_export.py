#!/usr/bin/env python3
"""
T-147: fabric head retrain on SEGMENTED worn-domain crops (union with flat-lays).

    GH_TOKEN=$(gh auth token) colab run --gpu T4 --session wren-t147-fabric \\
      --env GH_TOKEN=$(gh auth token) --timeout 3600 \\
      <abs>/ml/experiments/train_fabric_segmented_export.py

T-107's GLCM fabric head trained on Marqo flat-lays; deployment computes
features on segmented crops composited over white. The flywheel's 20k
segmented Polyvore crops (image_id joins owj item ids -> keyword labels,
3,888 labeled / 7 classes >=200) let us train in the deployment domain.

Arms (union, the T-141-winning pattern):
  - flat-lay: Marqo/polyvore HF streaming, same staging caps as the shipped
    head's export run (<=700/class)
  - segmented: flywheel-corpus-1 release crops + polyvore_fabric_labels.json

Vals (disjoint per arm):
  - segmented val  = the domain delta measurement; BOTH heads eval here
  - flat-lay val   = home-turf regression for the union head

Gate: union head must match/beat the SHIPPED flat-lay head on the segmented
val (domain shift fixed or not) without collapsing on flat-lay val (<0.65).
Weight swap (fabric-glcm-weights.ts, FABRIC_SPEC export) only on pass.
"""
from __future__ import annotations

import base64
import json
import os
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image

SEED = 20261218
ROOT = Path("/content/work")
MAX_PER_CLASS = 700
MIN_PER_CLASS = 200
MAX_NEGATIVES = 4000
FLAT_VAL_FRAC = 0.2
FLAT_GATE = 0.65

FABRIC_CLASSES = [
    "leather", "denim", "silk", "wool", "cotton", "suede",
    "knit", "lace", "velvet", "linen", "chiffon", "canvas",
]


def pip_install() -> None:
    subprocess.run([sys.executable, "-m", "pip", "install", "-q", "datasets", "scikit-learn", "pillow"], check=True)


def fetch_release_asset(tag: str, name: str, dest: Path) -> Path:
    token = os.environ.get("GH_TOKEN")
    repo = "anaypurohit0907/StyleMe.ai"
    hdr = {"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json"}
    rel = json.load(urllib.request.urlopen(urllib.request.Request(
        f"https://api.github.com/repos/{repo}/releases", headers=hdr)))
    rid = next(r["id"] for r in rel if r["tag_name"] == tag)
    assets = json.load(urllib.request.urlopen(urllib.request.Request(
        f"https://api.github.com/repos/{repo}/releases/{rid}/assets", headers=hdr)))
    aid = next(a["id"] for a in assets if a["name"] == name)
    req = urllib.request.Request(
        f"https://api.github.com/repos/{repo}/releases/assets/{aid}",
        headers={**hdr, "Accept": "application/octet-stream"})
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
    if (ROOT / "polyvore_fabric_labels.json").exists() and (ROOT / "polyvore" / "crops").is_dir():
        return
    tar = fetch_release_asset("flywheel-corpus-1", "flywheel-corpus-1.tar.gz", ROOT / "corpus.tar.gz")
    subprocess.run(["tar", "xzf", str(tar), "-C", str(ROOT)], check=True)
    fetch_release_asset("flywheel-corpus-1", "polyvore_fabric_labels.json", ROOT / "polyvore_fabric_labels.json")
    subprocess.run(["rm", str(tar)], check=True)


# ------------------------------------------------------------- v2 features
# (identical math to ml/experiments/train_fabric_glcm_export.py — the parity
# contract with packages/engine/src/fabric.ts; keep the copies in lockstep)

def box_resize(rgb: np.ndarray, dw: int, dh: int) -> np.ndarray:
    h, w = rgb.shape[0], rgb.shape[1]
    xs = (np.arange(dw, dtype=np.float64) + 0.5) * (w / dw)
    ys = (np.arange(dh, dtype=np.float64) + 0.5) * (h / dh)
    x0s = np.floor(xs - w / (2 * dw)).clip(0, w).astype(int)
    x1s = np.ceil(xs + w / (2 * dw)).clip(0, w).astype(int)
    y0s = np.floor(ys - h / (2 * dh)).clip(0, h).astype(int)
    y1s = np.ceil(ys + h / (2 * dh)).clip(0, h).astype(int)
    out = np.zeros((dh, dw, rgb.shape[2]), dtype=np.float64)
    acc = np.zeros((dh, dw, 1), dtype=np.float64)
    for dy in range(dh):
        y0, y1 = y0s[dy], y1s[dy]
        for dx in range(dw):
            x0, x1 = x0s[dx], x1s[dx]
            cell = rgb[y0:y1, x0:x1]
            out[dy, dx] = cell.reshape(-1, rgb.shape[2]).sum(axis=0)
            acc[dy, dx] = cell.shape[0] * cell.shape[1]
    return out / acc


def rgb_to_hsv_vec(rgb01: np.ndarray) -> np.ndarray:
    r, g, b = rgb01[..., 0], rgb01[..., 1], rgb01[..., 2]
    mx = np.maximum(np.maximum(r, g), b)
    mn = np.minimum(np.minimum(r, g), b)
    d = mx - mn
    safe_d = np.where(d > 0, d, 1.0)
    h = np.zeros_like(mx)
    m3 = d > 0
    is_r = (mx == r) & m3
    is_g = (mx == g) & m3 & ~is_r
    is_b = m3 & ~is_r & ~is_g
    h = np.where(is_r, ((g - b) / safe_d + np.where(g < b, 6.0, 0.0)) * 60.0, h)
    h = np.where(is_g, (b - r) / safe_d * 60.0 + 120.0, h)
    h = np.where(is_b, (r - g) / safe_d * 60.0 + 240.0, h)
    s = np.where(mx > 0, d / np.where(mx > 0, mx, 1.0), 0.0)
    return np.stack([h / 360.0, s, mx], axis=-1)


def glcm_matrix(gray: np.ndarray, distance: int, angle: float) -> np.ndarray:
    off_r = int(round(np.sin(angle) * distance))
    off_c = int(round(np.cos(angle) * distance))
    h, w = gray.shape
    r0, r1 = max(0, -off_r), min(h, h - off_r)
    c0, c1 = max(0, -off_c), min(w, w - off_c)
    a = gray[r0:r1, c0:c1]
    b = gray[r0 + off_r : r1 + off_r, c0 + off_c : c1 + off_c]
    P = np.zeros((8, 8), dtype=np.float64)
    np.add.at(P, (a.ravel(), b.ravel()), 1.0)
    P = P + P.T
    s = P.sum()
    return P / s if s > 0 else P


def glcm_props(P: np.ndarray) -> dict:
    i = np.arange(8.0)
    I, J = np.meshgrid(i, i, indexing="ij")
    diff = I - J
    ad = np.abs(diff)
    out = {
        "contrast": float((P * diff * diff).sum()),
        "dissimilarity": float((P * ad).sum()),
        "homogeneity": float((P / (1.0 + diff * diff)).sum()),
        "ASM": float((P * P).sum()),
    }
    out["energy"] = float(np.sqrt(max(out["ASM"], 0.0)))
    Px = P.sum(axis=1)
    mu_x = float((Px * i).sum())
    Py = P.sum(axis=0)
    mu_y = float((Py * i).sum())
    sig_x = float(np.sqrt((Px * (i - mu_x) ** 2).sum()))
    sig_y = float(np.sqrt((Py * (i - mu_y) ** 2).sum()))
    denom = sig_x * sig_y
    out["correlation"] = float(((I - mu_x) * (J - mu_y) * P).sum() / denom) if denom > 0 else 0.0
    return out


ANGLES = [0.0, np.pi / 4, np.pi / 2, 3 * np.pi / 4]
DISTANCES = [1, 2, 4]


def fabric_features(rgb: np.ndarray) -> np.ndarray:
    gray128 = box_resize(rgb.astype(np.float64), 128, 128)
    L = (19595.0 * gray128[..., 0] + 38470.0 * gray128[..., 1] + 7471.0 * gray128[..., 2] + 32768.0) / 65536.0
    g = np.minimum(np.clip(np.floor(L), 0, 255).astype(np.uint8) >> 5, 7)
    feats: list[float] = []
    props = {p: [] for p in ("contrast", "dissimilarity", "homogeneity", "ASM", "energy", "correlation")}
    for d in DISTANCES:
        for a in ANGLES:
            pv = glcm_props(glcm_matrix(g, d, a))
            for p in props:
                props[p].append(pv[p])
    for p in ("contrast", "dissimilarity", "homogeneity", "ASM", "energy", "correlation"):
        v = np.array(props[p])
        feats.extend([float(v.min()), float(v.mean()), float(v.max())])
    hsv = rgb_to_hsv_vec(box_resize(rgb.astype(np.float64), 64, 64) / 255.0)
    for ch in range(3):
        c = hsv[..., ch].ravel()
        mu = float(c.mean())
        feats.extend([mu, float(c.std()), float(((c - mu) ** 3).mean())])
    return np.array(feats, dtype=np.float64)


def features_of_image(img: Image.Image) -> np.ndarray:
    """RGBA -> composite over white (deployment semantics), then v2 features."""
    if img.mode == "RGBA":
        bg = Image.new("RGBA", img.size, (255, 255, 255, 255))
        img = Image.alpha_composite(bg, img)
    return fabric_features(np.asarray(img.convert("RGB")))


def load_shipped_head() -> tuple[list[str], np.ndarray, np.ndarray, np.ndarray, np.ndarray, float]:
    """Fetch the shipped FABRIC_SPEC from the repo and unpack for scoring."""
    token = os.environ.get("GH_TOKEN")
    repo = "anaypurohit0907/StyleMe.ai"
    req = urllib.request.Request(
        f"https://api.github.com/repos/{repo}/contents/packages/engine/src/fabric-glcm-weights.ts",
        headers={"Authorization": f"Bearer {token}", "Accept": "application/vnd.github.raw"})
    src = urllib.request.urlopen(req).read().decode()
    spec = json.loads(src.split("export const FABRIC_SPEC = ")[1].split(" as const;")[0])
    return (
        spec["classes"],
        np.array(spec["scalerMean"], dtype=np.float64),
        np.array(spec["scalerScale"], dtype=np.float64),
        np.array(spec["coef"], dtype=np.float64),
        np.array(spec["intercept"], dtype=np.float64),
        float(spec["heldOut"]["meanOvrAuc"]),
    )


def main() -> None:
    t0 = time.time()
    pip_install()
    ensure_corpus()
    labels = json.load(open(ROOT / "polyvore_fabric_labels.json"))

    # ---- segmented arm: flywheel crops, labels via image_id join.
    import glob
    seg_items: list[tuple[str, str]] = []  # (crop path, class)
    per_class: dict[str, int] = {}
    for path in sorted(glob.glob(str(ROOT / "polyvore" / "crops" / "*.jpg"))):
        iid = Path(path).stem
        cls = labels.get(iid)
        if cls and per_class.get(cls, 0) < MAX_PER_CLASS:
            per_class[cls] = per_class.get(cls, 0) + 1
            seg_items.append((path, cls))
    # Lead ruling (Onyx, PR #23 review): ship at the SHIPPED head's exact
    # 9-class coverage — knit (548 flat-lay) and chiffon (267 flat-lay) have
    # enough union data; the 200-item floor applies to the UNION, not the
    # segmented subset alone.
    keep = ["leather", "denim", "silk", "wool", "cotton", "suede", "knit", "lace", "chiffon"]
    seg_items = [(p, c) for p, c in seg_items if c in keep]
    from collections import Counter
    print("segmented labeled:", dict(Counter(c for _, c in seg_items)), flush=True)

    # Segmented val: fixed 20% per class (deterministic).
    rng = np.random.RandomState(SEED)
    by_cls: dict[str, list[str]] = {}
    for p, c in seg_items:
        by_cls.setdefault(c, []).append(p)
    seg_val: set[str] = set()
    for c, paths in by_cls.items():
        idx = np.arange(len(paths))
        rng.shuffle(idx)
        n_val = max(1, int(len(paths) * 0.2))
        seg_val.update(paths[i] for i in idx[:n_val])

    # ---- flat-lay arm: Marqo streaming, same staging as the shipped head.
    from datasets import load_dataset
    dd = load_dataset("Marqo/polyvore", streaming=True)
    split = next(iter(dd)) if hasattr(dd, "keys") else None
    ds = dd[split] if split else dd
    flat_items: list[tuple[str, str]] = []  # (temp path, class)
    flat_counts: dict[str, int] = {c: 0 for c in FABRIC_CLASSES}
    n_neg = n_seen = 0
    tmp = ROOT / "flat"
    tmp.mkdir(exist_ok=True)
    for row in ds:
        n_seen += 1
        if n_seen > 45000:
            break
        text = " ".join(filter(None, [str(row.get(k) or "") for k in ("title", "text")])).lower()
        cls = next((c for c in FABRIC_CLASSES if c in text), None)
        if cls and flat_counts[cls] < MAX_PER_CLASS:
            flat_counts[cls] += 1
        elif not cls and n_neg < MAX_NEGATIVES:
            n_neg += 1
            cls = "__none__"
        else:
            continue
        img = row.get("image")
        if img is None:
            continue
        p = tmp / f"f{len(flat_items)}.jpg"
        img.convert("RGB").save(p, quality=92)
        flat_items.append((str(p), cls))
    print(f"flat-lay staged: {len(flat_items)} (seen {n_seen})", flush=True)
    flat_items = [(p, c) for p, c in flat_items if c in keep or c == "__none__"]
    flat_train = [(p, c) for p, c in flat_items if not p.endswith("__val")]
    flat_classes = [c for c in keep] + ["__none__"]
    # flat val: hold out 20% of flat items per class
    by_cls_f: dict[str, list[tuple[str, str]]] = {}
    for p, c in flat_items:
        by_cls_f.setdefault(c, []).append((p, c))
    flat_val: list[tuple[str, str]] = []
    for c, items in by_cls_f.items():
        idx = np.arange(len(items))
        rng.shuffle(idx)
        n_val = max(1, int(len(items) * FLAT_VAL_FRAC))
        flat_val.extend(items[i] for i in idx[:n_val])
    flat_train = [it for c in keep + ["__none__"] for it in by_cls_f[c][max(1, int(len(by_cls_f[c]) * FLAT_VAL_FRAC)):]]

    # ---- features
    def featurize(items):
        X = []
        y = []
        for p, c in items:
            X.append(features_of_image(Image.open(p)))
            y.append(c)
        return X, y

    print("featurizing segmented...", flush=True)
    Xseg, yseg = featurize(seg_items)
    print("featurizing flat-lay...", flush=True)
    Xflat_tr, yflat_tr = featurize(flat_train)
    Xflat_va, yflat_va = featurize(flat_val)

    from sklearn.linear_model import LogisticRegression
    from sklearn.metrics import roc_auc_score
    from sklearn.preprocessing import StandardScaler

    seg_mask_val = np.array([p in seg_val for p, _ in seg_items])
    Xseg_tr, yseg_tr = [x for x, m in zip(Xseg, seg_mask_val) if not m], [c for c, m in zip(yseg, seg_mask_val) if not m]
    Xseg_va, yseg_va = [x for x, m in zip(Xseg, seg_mask_val) if m], [c for c, m in zip(yseg, seg_mask_val) if m]

    classes = keep + ["__none__"]

    def encode(y):
        return np.array([classes.index(v) for v in y])

    Xtr = np.stack(Xseg_tr + Xflat_tr)
    ytr = encode(yseg_tr + yflat_tr)
    scaler = StandardScaler().fit(Xtr)
    clf = LogisticRegression(max_iter=4000, C=1.0).fit(scaler.transform(Xtr), ytr)

    def mean_ovr(y_keep_encoded: np.ndarray, P: np.ndarray) -> tuple[float, dict]:
        """Mean one-vs-rest AUC over keep-classes + per-class table (lead's
        review ask); P columns follow keep order."""
        aucs = []
        per_class: dict[str, float] = {}
        for ci in range(len(keep)):
            ybin = (y_keep_encoded == ci).astype(int)
            if ybin.sum() >= 30 and 0 < ybin.sum() < len(ybin):
                a = roc_auc_score(ybin, P[:, ci])
                aucs.append(a)
                per_class[keep[ci]] = round(float(a), 4)
            else:
                per_class[keep[ci]] = None
        return (float(np.mean(aucs)) if aucs else 0.0), per_class

    # Union head evals (clf classes_: 0..len(keep)-1 = keep order, then none).
    Xsv = np.stack(Xseg_va)
    ysv_keep = np.array([keep.index(c) for c in yseg_va])
    P_new_seg = clf.predict_proba(scaler.transform(Xsv))[:, : len(keep)]
    seg_auc_new, seg_per_class_new = mean_ovr(ysv_keep, P_new_seg)

    Xfv = np.stack(Xflat_va)
    yfv_keep = np.array([keep.index(c) for c in yflat_va if c in keep])
    Xfv_keep = [x for x, c in zip(Xflat_va, yflat_va) if c in keep]
    if Xfv_keep:
        Xfv = np.stack(Xfv_keep)
    P_new_flat = clf.predict_proba(scaler.transform(Xfv))[:, : len(keep)]
    flat_auc_new, flat_per_class_new = mean_ovr(yfv_keep, P_new_flat)

    # Shipped head on the SAME segmented val (the domain delta). Map keep
    # classes to the SHIPPED model's class order — coef rows are alphabetical
    # in the shipped export, NOT keep order.
    sh_classes, sh_mean, sh_scale, sh_coef, sh_inter, sh_auc_flat = load_shipped_head()

    def shipped_softmax(X):
        Z = ((X - sh_mean) / sh_scale) @ sh_coef.T + sh_inter
        Z = Z - Z.max(axis=1, keepdims=True)
        E = np.exp(Z)
        return E / E.sum(axis=1, keepdims=True)

    P_ship_seg = shipped_softmax(Xsv)[:, [sh_classes.index(c) for c in keep]]
    seg_auc_shipped, seg_per_class_shipped = mean_ovr(ysv_keep, P_ship_seg)

    report = {
        "spec": "v2-parity, union segmented+flat-lay",
        "segmented_train": int(len(yseg_tr)),
        "flat_train": int(len(yflat_tr)),
        "segmented_val": {"n": int(len(yseg_va)), "union_head_auc": round(seg_auc_new, 4), "shipped_head_auc": round(seg_auc_shipped, 4), "per_class_union": seg_per_class_new, "per_class_shipped": seg_per_class_shipped},
        "flat_val": {"n": int(len(yflat_va)), "union_head_auc": round(flat_auc_new, 4), "shipped_head_flat_baseline": round(sh_auc_flat, 4), "per_class_union": flat_per_class_new},
        "classes": keep,
        "elapsed_s": round(time.time() - t0, 1),
    }
    print(json.dumps(report, indent=1), flush=True)

    go = seg_auc_new >= seg_auc_shipped and flat_auc_new >= FLAT_GATE
    if not go:
        print(f"NO-GO: seg {seg_auc_new:.4f} vs shipped {seg_auc_shipped:.4f}; flat {flat_auc_new:.4f} — no swap", flush=True)
        print("EVAL_B64:" + base64.b64encode(json.dumps(report).encode()).decode(), flush=True)
        return

    spec = {
        "classes": classes,
        "featureCount": 27,
        "scalerMean": [round(float(v), 10) for v in scaler.mean_],
        "scalerScale": [round(float(v), 10) for v in scaler.scale_],
        "coef": [[round(float(v), 10) for v in row] for row in clf.coef_],
        "intercept": [round(float(v), 10) for v in clf.intercept_],
        "glcm": {"size": 128, "levels": 8, "distances": [1, 2, 4], "angles": [0.0, 0.7853981633974483, 1.5707963267948966, 2.356194490192345], "props": ["contrast", "dissimilarity", "homogeneity", "ASM", "energy", "correlation"], "stats": ["min", "mean", "max"]},
        "hsv": {"size": 64, "moments": ["mean", "std", "third"]},
        "heldOut": {"segmentedOvR": {"unionHead": round(seg_auc_new, 4), "shippedHead": round(seg_auc_shipped, 4)}, "flatOvR": round(flat_auc_new, 4), "nSegVal": int(len(yseg_va))},
        "trainCounts": {"segmented": int(len(yseg_tr)), "flat": int(len(yflat_tr))},
        "exportedAt": "2026-12-19",
    }
    ts = (
        "// T-147: fabric GLCM classifier retrained on segmented worn-domain crops\n"
        "// (union with flat-lays; segmented val AUC " + f"{seg_auc_new:.4f}" + " vs shipped flat-lay head "
        + f"{seg_auc_shipped:.4f}" + "; flat-val " + f"{flat_auc_new:.4f}" + "). Do not hand-edit;\n"
        "// regenerate via ml/experiments/train_fabric_segmented_export.py. Parity contract:\n"
        "// packages/engine/src/fabric.ts implements the v2 spec exactly.\n"
        "export const FABRIC_SPEC = " + json.dumps(spec, indent=1, separators=(",", ": ")) + " as const;\n"
    )
    print("GO: weights exported", flush=True)
    print("TS_B64:" + base64.b64encode(ts.encode()).decode(), flush=True)
    print("EVAL_B64:" + base64.b64encode(json.dumps(report).encode()).decode(), flush=True)


if __name__ == "__main__":
    main()
