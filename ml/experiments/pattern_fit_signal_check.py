#!/usr/bin/env python3
"""T-171 — real-crop signal check for the pattern/fit zero-shot groups.

Root cause (Rei, 2026-12-21): taxonomy prompts are keyed `patterns:*` /
`fits:*` (plural) but every caller asks zero_shot(e, "pattern") / "fit"
(singular), so the lookup is empty and the caller falls back to
"solid"/"regular" 100% of the time. Prompt embeddings themselves are healthy.

This script runs the shipped MobileCLIP-S1 ONNX encoder (raw 0..1, the
T-161 contract) on a real-crop pack (Polyvore flywheel crops with weak text
labels) and reports, per group:
  - prediction distribution + top-1/top-2 cosine margin (before = singular
    key -> fallback; after = plural key -> argmax)
  - weak-label accuracy / per-class recall vs Polyvore text labels
  - control groups (slot/formality/seasons/materials) margins for reference

Remote CPU Colab only (ONNX; high-compute policy).
"""
from __future__ import annotations

import argparse
import base64
import io
import json
import os
import time
import urllib.request
import zipfile
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np
from PIL import Image

SIZE = 256

PATTERN_ALIAS = {
    "striped": "striped",
    "plaid": "check",
    "floral": "floral",
    "animal": "animal",
    "graphic": "graphic",
    "polka-dot": "other",
    "other": "other",
    "solid": "solid",
}


def log(msg: str) -> None:
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)


def fetch_onnx(dest: Path) -> Path:
    if dest.exists() and dest.stat().st_size > 1_000_000:
        return dest
    repo = os.environ.get("GH_REPO", "anaypurohit0907/StyleMe.ai")
    hdr = {"Accept": "application/vnd.github+json"}
    meta = json.load(
        urllib.request.urlopen(
            urllib.request.Request(f"https://api.github.com/repos/{repo}/releases/tags/vision-v2", headers=hdr)
        )
    )
    asset = next(a for a in meta["assets"] if a["name"] == "styleme_vision_v2.zip")
    req = urllib.request.Request(asset["url"], headers={**hdr, "Accept": "application/octet-stream"})
    data = urllib.request.urlopen(req).read()
    zf = zipfile.ZipFile(io.BytesIO(data))
    member = next(n for n in zf.namelist() if n.endswith("mobileclip_s1_image.onnx"))
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(zf.read(member))
    log(f"onnx fetched: {dest} ({dest.stat().st_size/1e6:.1f} MB)")
    return dest


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--tar", default="/content/t171_pack.tar")
    ap.add_argument("--onnx", default="/content/mobileclip_s1_image.onnx")
    ap.add_argument("--taxonomy", default="/content/taxonomy.json")
    ap.add_argument("--prompts", default="/content/prompt_embeddings.npy")
    ap.add_argument("--work", default="/content/t171")
    ap.add_argument("--out", default="/content/pattern_fit_signal_check.json")
    ap.add_argument("--limit", type=int, default=0)
    args, _ = ap.parse_known_args()
    t0 = time.time()
    import tarfile

    import onnxruntime as ort

    work = Path(args.work)
    work.mkdir(parents=True, exist_ok=True)
    if not (work / "labels.jsonl").exists():
        with tarfile.open(args.tar) as t:
            t.extractall(work, filter="data")
    rows = [json.loads(line) for line in (work / "labels.jsonl").read_text().splitlines() if line]
    if args.limit:
        rows = rows[: args.limit]
    log(f"crops: {len(rows)}")

    tax = json.loads(Path(args.taxonomy).read_text())
    prompt_emb = np.load(args.prompts).astype(np.float32)
    groups: dict[str, dict[str, np.ndarray]] = defaultdict(dict)
    for i, key in enumerate(tax["prompts"]):
        g, _, v = key.partition(":")
        groups[g][v] = prompt_emb[i]

    def zero_shot(emb: np.ndarray, group: str) -> tuple[str | None, float | None, dict[str, float]]:
        table = groups.get(group, {})
        if not table:
            return None, None, {}
        sims = {label: float(np.dot(emb, vec)) for label, vec in table.items()}
        ranked = sorted(sims.items(), key=lambda kv: kv[1], reverse=True)
        margin = ranked[0][1] - ranked[1][1] if len(ranked) > 1 else None
        return ranked[0][0], margin, sims

    onnx_path = fetch_onnx(Path(args.onnx))
    sess = ort.InferenceSession(str(onnx_path), providers=["CPUExecutionProvider"])
    in_name = sess.get_inputs()[0].name

    def embed(img: Image.Image) -> np.ndarray:
        im = img.convert("RGB")
        s = min(im.size)
        if s != SIZE:
            scale = SIZE / s
            im = im.resize((round(im.width * scale), round(im.height * scale)), Image.BILINEAR)
        left = (im.width - SIZE) // 2
        top = (im.height - SIZE) // 2
        im = im.crop((left, top, left + SIZE, top + SIZE))
        x = np.asarray(im, dtype=np.float32) / 255.0
        x = x.transpose(2, 0, 1)[None]
        out = sess.run(None, {in_name: x})[0][0]
        return out / (np.linalg.norm(out) + 1e-9)

    fixed_groups = {"pattern": "patterns", "fit": "fits", "slot": "slot", "formality": "formality",
                    "season": "seasons", "material": "materials"}
    wrong_groups = {"pattern": "pattern", "fit": "fit"}
    preds: dict[str, list[str]] = defaultdict(list)
    margins: dict[str, list[float]] = defaultdict(list)
    before_preds: dict[str, Counter] = defaultdict(Counter)
    pattern_acc = Counter()
    fit_acc = Counter()
    pattern_conf: dict[str, Counter] = defaultdict(Counter)
    fit_conf: dict[str, Counter] = defaultdict(Counter)
    pattern_recall = defaultdict(lambda: [0, 0])
    fit_recall = defaultdict(lambda: [0, 0])
    errors = 0
    for i, row in enumerate(rows):
        p = work / "crops" / row["crop"]
        try:
            e = embed(Image.open(p))
        except Exception:
            errors += 1
            continue
        for name, key in fixed_groups.items():
            label, margin, _ = zero_shot(e, key)
            if label is not None:
                preds[name].append(label)
                if margin is not None:
                    margins[name].append(margin)
        for name, key in wrong_groups.items():
            label, _, _ = zero_shot(e, key)
            before_preds[name][label if label is not None else "__none__"] += 1
        pat_pred = zero_shot(e, "patterns")[0] or "solid"
        fit_pred = zero_shot(e, "fits")[0] or "regular"
        if row.get("pattern_text"):
            truth = PATTERN_ALIAS.get(row["pattern_text"], row["pattern_text"])
            pattern_acc["n"] += 1
            if pat_pred == truth:
                pattern_acc["hit"] += 1
            pattern_conf[truth][pat_pred] += 1
            pattern_recall[truth][0] += 1
            if pat_pred == truth:
                pattern_recall[truth][1] += 1
        if row.get("fit_text"):
            truth = row["fit_text"]
            fit_acc["n"] += 1
            if fit_pred == truth:
                fit_acc["hit"] += 1
            fit_conf[truth][fit_pred] += 1
            fit_recall[truth][0] += 1
            if fit_pred == truth:
                fit_recall[truth][1] += 1
        if (i + 1) % 300 == 0:
            log(f"embedded {i+1}/{len(rows)} elapsed={time.time()-t0:.0f}s")

    def stats(vals: list[float]) -> dict:
        if not vals:
            return {}
        a = np.array(vals)
        return {
            "mean": round(float(a.mean()), 4),
            "p10": round(float(np.percentile(a, 10)), 4),
            "p50": round(float(np.percentile(a, 50)), 4),
            "p90": round(float(np.percentile(a, 90)), 4),
        }

    dist = {name: dict(Counter(vals).most_common()) for name, vals in preds.items()}
    result = {
        "task": "T-171 pattern/fit zero-shot signal check (real Polyvore crops + weak text labels)",
        "n_crops": len(rows),
        "n_errors": errors,
        "root_cause": "taxonomy prompt keys are plural (patterns:*, fits:*) but callers asked zero_shot(e, 'pattern'/'fit') -> empty lookup -> fallback defaults",
        "before_fix_preds_singular_key": {
            name: dict(c) for name, c in before_preds.items()
        },
        "after_fix_distribution_plural_key": dist,
        "margins_top1_minus_top2": {name: stats(vals) for name, vals in margins.items()},
        "pattern_text_weak_label": {
            "n": pattern_acc["n"],
            "accuracy": round(pattern_acc["hit"] / max(1, pattern_acc["n"]), 4),
            "per_class_recall": {
                k: round(v[1] / max(1, v[0]), 4) for k, v in pattern_recall.items()
            },
            "confusion": {k: dict(v) for k, v in pattern_conf.items()},
        },
        "fit_text_weak_label": {
            "n": fit_acc["n"],
            "accuracy": round(fit_acc["hit"] / max(1, fit_acc["n"]), 4),
            "per_class_recall": {
                k: round(v[1] / max(1, v[0]), 4) for k, v in fit_recall.items()
            },
            "confusion": {k: dict(v) for k, v in fit_conf.items()},
        },
        "elapsed_s": round(time.time() - t0, 1),
    }
    blob = json.dumps(result, indent=1)
    Path(args.out).write_text(blob)
    log(json.dumps({k: result[k] for k in ("after_fix_distribution_plural_key", "margins_top1_minus_top2", "pattern_text_weak_label", "fit_text_weak_label")})[:2500])
    log("EVAL_B64:" + base64.b64encode(blob.encode()).decode())


if __name__ == "__main__":
    main()
