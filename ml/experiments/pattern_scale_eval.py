#!/usr/bin/env python3
"""T-151 (D13) validation — pattern scale/boldness metric vs labeled crops.

Mirrors `patternScaleFromGray` (packages/engine/src/pattern-scale.ts):
64×64 grayscale → 2D FFT energy-weighted mean radial frequency + Sobel edge
density → score 0 (fine/subtle) .. 1 (bold/large).

Inputs: a crops directory + a JSONL manifest where each row carries `crop`
(path relative to crops dir or absolute) and a pattern label (`pattern` or
`gt_pattern`: solid/striped/check/floral/graphic/animal/other). Prints mean
score per class and the solid-vs-pattern separation; a *signal* check is the
ordering striped/floral/check extremes vs solid, not a learned gate.

Run locally (synthetic self-test):   python3 ml/experiments/pattern_scale_eval.py --selftest
Run on labeled crops (remote VM):    python3 ml/experiments/pattern_scale_eval.py \
    --crops ml/data/flywheel/fashionpedia/crops --manifest ml/data/flywheel/fashionpedia/manifest.jsonl
"""

from __future__ import annotations

import argparse
import json
import os
import sys
from collections import defaultdict

import numpy as np
from PIL import Image

N = 64


def pattern_scale_from_gray(gray: np.ndarray) -> dict:
    """gray: (64, 64) float array 0..1 → {score, dominantFreq, edgeDensity}."""
    if gray.shape != (N, N):
        raise ValueError("expected 64x64 gray")
    g = gray.astype(np.float64) - float(gray.mean())
    spec = np.fft.fft2(g)
    mag2 = (spec.real**2) + (spec.imag**2)
    ys, xs = np.mgrid[0:N, 0:N]
    fx = np.minimum(xs, N - xs) / N
    fy = np.minimum(ys, N - ys) / N
    freq = np.hypot(fx, fy)
    total = float(mag2[1:, 1:].sum() + mag2[0, 1:].sum() + mag2[1:, 0].sum())
    if total > 1e-9:
        weighted = mag2 * freq
        weighted[0, 0] = 0.0
        dominant_freq = float(weighted.sum() / total)
    else:
        dominant_freq = 0.0
    gx = (gray[1:-1, 2:] - gray[1:-1, :-2]) / 2.0
    gy = (gray[2:, 1:-1] - gray[:-2, 1:-1]) / 2.0
    edge_density = float(np.hypot(gx, gy).mean())
    clamp01 = lambda x: max(0.0, min(1.0, x))
    freq_score = clamp01((dominant_freq - 0.04) / (0.22 - 0.04))
    edge_score = clamp01(edge_density / 0.5)
    smallness = 0.65 * freq_score + 0.35 * edge_score
    score = 0.0 if edge_density < 0.01 else clamp01(1.0 - smallness)
    return {"score": score, "dominantFreq": dominant_freq, "edgeDensity": edge_density}


def score_image(path: str) -> dict:
    img = Image.open(path).convert("L").resize((N, N), Image.BILINEAR)
    return pattern_scale_from_gray(np.asarray(img, dtype=np.float64) / 255.0)


def selftest() -> int:
    def checker(cell: int) -> np.ndarray:
        ys, xs = np.mgrid[0:N, 0:N]
        return np.where((xs // cell + ys // cell) % 2 == 0, 0.85, 0.15)

    fine = pattern_scale_from_gray(checker(4))["score"]
    med = pattern_scale_from_gray(checker(8))["score"]
    large = pattern_scale_from_gray(checker(16))["score"]
    solid = pattern_scale_from_gray(np.full((N, N), 0.5))["score"]
    print(f"selftest: fine={fine:.3f} med={med:.3f} large={large:.3f} solid={solid:.3f}")
    ok = fine < 0.33 <= med < 0.66 <= large and solid == 0.0
    print("selftest:", "PASS" if ok else "FAIL")
    return 0 if ok else 1


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--selftest", action="store_true")
    ap.add_argument("--crops", help="directory of crop images")
    ap.add_argument("--manifest", help="JSONL rows with crop + pattern/gt_pattern")
    ap.add_argument("--label-key", default="pattern", help="manifest label field (pattern or gt_pattern)")
    ap.add_argument("--limit", type=int, default=2000)
    args = ap.parse_args()
    if args.selftest:
        return selftest()
    if not args.crops or not args.manifest:
        print("error: --crops + --manifest (or --selftest)", file=sys.stderr)
        return 1
    per_class: dict[str, list[float]] = defaultdict(list)
    n = 0
    with open(args.manifest, "r", encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if not line:
                continue
            row = json.loads(line)
            label = row.get(args.label_key) or row.get("pattern") or row.get("gt_pattern")
            crop = row.get("crop")
            if not label or not crop:
                continue
            path = crop if os.path.isabs(crop) else os.path.join(args.crops, crop)
            if not os.path.exists(path):
                # Manifests often store `crops/<file>` relative to the source
                # dir — try the basename inside --crops, then manifest-relative.
                alt = os.path.join(args.crops, os.path.basename(crop))
                alt2 = os.path.join(os.path.dirname(args.manifest), crop)
                path = alt if os.path.exists(alt) else alt2
            if not os.path.exists(path):
                continue
            try:
                res = score_image(path)
            except Exception:  # noqa: BLE001 — one bad crop must not sink the eval
                continue
            per_class[str(label)].append(res["score"])
            n += 1
            if n >= args.limit:
                break
    if not per_class:
        print("no scored crops — check --crops/--manifest/label key", file=sys.stderr)
        return 1
    print(f"scored {n} crops")
    for label in sorted(per_class):
        vals = np.asarray(per_class[label])
        print(f"  {label:10s} n={len(vals):5d} mean={vals.mean():.3f} p10={np.percentile(vals, 10):.3f} p90={np.percentile(vals, 90):.3f}")
    if "solid" in per_class:
        solid_mean = float(np.mean(per_class["solid"]))
        pattern_vals = [v for k, vs in per_class.items() if k != "solid" for v in vs]
        print(f"solid mean={solid_mean:.3f} vs patterned mean={np.mean(pattern_vals):.3f} (signal check: patterned should score higher/bolder than solid)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
