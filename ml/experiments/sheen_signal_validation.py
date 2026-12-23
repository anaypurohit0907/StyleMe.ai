#!/usr/bin/env python3
"""
T-149 D9 validation: sheen/luster specular-ratio proxy (top-1% L* − median L*).

    GH_TOKEN=$(gh auth token) colab run --session wren-t149-sheen \\
      --env GH_TOKEN=$(gh auth token) --timeout 3600 \\
      <abs>/ml/experiments/sheen_signal_validation.py

Honest gate BEFORE any wiring (task mandate): the local Fashionpedia mirror
carries no attribute annotations (bbox/category/mask only), so supervision
comes from the established Polyvore text-mining pattern:
  - sheen arm: satin/metallic/sequin/glitter/glossy/shiny/sparkl/iridescent/
    lame/chrome/foil mentions (564 segmented crops)
  - matte arm: cotton/denim/wool/knit/canvas items WITHOUT sheen mentions
    (1,706 segmented crops)
Segmented crops are garment-only, so the specular ratio needs no extra
masking — every opaque pixel is garment.

Metric per crop: sRGB -> CIELAB L* over garment pixels (composite-over-white
for RGBA, matching the deployment tagger), ratio = mean(top-1% L*) − median L*.
Report: arm AUC + per-subclass ordering (metallic > satin > matte) + band
cutoffs. Gate: AUC >= 0.65 (code gates on AUC only; metallic > matte median
ordering and bands are reported, not gating).
"""
from __future__ import annotations

import json
import os
import subprocess
import sys
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path("/content/work")


def pip_install() -> None:
    subprocess.run([sys.executable, "-m", "pip", "install", "-q", "scikit-learn"], check=True)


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
    print(f"fetched {name}", flush=True)
    return dest


def ensure_corpus() -> None:
    ROOT.mkdir(parents=True, exist_ok=True)
    if (ROOT / "polyvore_sheen_labels.json").exists() and (ROOT / "polyvore" / "crops").is_dir():
        return
    tar = fetch_release_asset("flywheel-corpus-1", "flywheel-corpus-1.tar.gz", ROOT / "corpus.tar.gz")
    subprocess.run(["tar", "xzf", str(tar), "-C", str(ROOT)], check=True)
    fetch_release_asset("flywheel-corpus-1", "polyvore_sheen_labels.json", ROOT / "polyvore_sheen_labels.json")
    subprocess.run(["rm", str(tar)], check=True)


def srgb_to_lab_L(rgb01: np.ndarray) -> np.ndarray:
    """CIELAB L* from linear sRGB (D65). Vectorized."""
    def inv(u):
        return np.where(u <= 0.04045, u / 12.92, ((u + 0.055) / 1.055) ** 2.4)
    r = inv(rgb01[..., 0])
    g = inv(rgb01[..., 1])
    b = inv(rgb01[..., 2])
    y = 0.2126 * r + 0.7152 * g + 0.0722 * b
    return np.where(y > 0.008856, 116 * np.cbrt(y) - 16, 903.3 * y)


def specular_ratio(img: Image.Image) -> tuple[float, float]:
    """(ratio, median L*) over garment pixels. The flywheel crops are
    re-encoded JPGs with WHITE backgrounds; v2's flat >=246 threshold left
    JPEG-ringing background near garment edges (matte 90th-pct ratio hit 82
    L* — contamination, not signal). v3: background = near-white pixels
    FLOOD-FILLED from the image border (connected background regions only —
    interior garment highlights survive); crops whose garment area falls
    below 10% are dropped as unmaskable."""
    a = np.asarray(img.convert("RGB"), dtype=np.uint8)
    h, w = a.shape[:2]
    nearwhite = (a[..., 0] >= 240) & (a[..., 1] >= 240) & (a[..., 2] >= 240)
    # BFS flood fill from all border near-white pixels.
    bg = np.zeros((h, w), dtype=bool)
    stack: list[tuple[int, int]] = []
    for x in range(w):
        for y in (0, h - 1):
            if nearwhite[y, x] and not bg[y, x]:
                bg[y, x] = True
                stack.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if nearwhite[y, x] and not bg[y, x]:
                bg[y, x] = True
                stack.append((y, x))
    while stack:
        y, x = stack.pop()
        for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if 0 <= ny < h and 0 <= nx < w and nearwhite[ny, nx] and not bg[ny, nx]:
                bg[ny, nx] = True
                stack.append((ny, nx))
    m = ~bg
    if m.sum() < 0.10 * h * w:
        return float("nan"), float("nan")
    rgb = a.astype(np.float64) / 255.0
    L = srgb_to_lab_L(rgb)[m]
    L.sort()
    k = max(1, int(len(L) * 0.01))
    top1 = L[-k:].mean()
    med = float(np.median(L))
    return float(top1 - med), med


def main() -> None:
    pip_install()
    ensure_corpus()
    labels = json.load(open(ROOT / "polyvore_sheen_labels.json"))

    import glob
    rows = []  # (item_id, label, ratio, medianL)
    for path in sorted(glob.glob(str(ROOT / "polyvore" / "crops" / "*.jpg"))):
        iid = Path(path).stem
        lab = labels.get(iid)
        if not lab:
            continue
        ratio, med = specular_ratio(Image.open(path))
        if ratio == ratio:  # not NaN
            rows.append((iid, lab, ratio, med))
    print(f"scored: {len(rows)} crops", flush=True)

    from sklearn.metrics import roc_auc_score
    ratios = np.array([x[2] for x in rows])
    y = np.array([1 if x[1] == "sheen" else 0 for x in rows])
    auc = float(roc_auc_score(y, ratios))

    # Subclass ordering: metallic/satin/sequin vs matte, via owj text re-join
    # is not available on the VM — use the label file only (sheen umbrella).
    # Cutoff bands from quantiles of the two arms.
    rs = ratios[y == 1]
    rm = ratios[y == 0]
    bands = {
        "matte_cut": round(float(np.quantile(rm, 0.9)), 3),
        "satin_band": [round(float(np.quantile(rm, 0.9)), 3), round(float(np.quantile(rs, 0.5)), 3)],
        "metallic_cut": round(float(np.quantile(rs, 0.75)), 3),
        "sheen_median": round(float(np.median(rs)), 3),
        "matte_median": round(float(np.median(rm)), 3),
    }
    report = {
        "n_sheen": int((y == 1).sum()),
        "n_matte": int((y == 0).sum()),
        "auc": round(auc, 4),
        "bands": bands,
        "gate": {"rule": "AUC >= 0.65", "verdict": "GO" if auc >= 0.65 else "NO-GO"},
    }
    print(json.dumps(report, indent=1), flush=True)
    import base64
    print("EVAL_B64:" + base64.b64encode(json.dumps(report).encode()).decode(), flush=True)


if __name__ == "__main__":
    main()
