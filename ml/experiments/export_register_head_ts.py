#!/usr/bin/env python3
"""T-160 — emit packages/engine/src/register-head-weights.ts from
ml/artifacts/register_head.json (the trained pure-TS register head)."""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ARTIFACT = ROOT / "ml" / "artifacts" / "register_head.json"
OUT = ROOT / "packages" / "engine" / "src" / "register-head-weights.ts"


def fmt_row(vals: list[float]) -> str:
    lines = []
    for i in range(0, len(vals), 8):
        lines.append("  " + ", ".join(repr(float(v)) for v in vals[i : i + 8]) + ",")
    return "\n".join(lines)


def main() -> None:
    data = json.loads(ARTIFACT.read_text())
    classes = data["classes"]
    weights = data["weights"]
    intercepts = data["intercepts"]
    gate = data["battery"]["gate"]
    assert len(classes) == len(weights) == len(intercepts)
    assert all(len(w) == 512 for w in weights)
    rows = []
    for ci, cls in enumerate(classes):
        rows.append(f"  // {cls}\n  [\n{fmt_row(weights[ci])}\n  ],")
    ts = f"""// T-160 (D1): style-register head on frozen MobileCLIP-S1 outfit embeddings
// (L2-normalized mean of 512-d item embeddings, raw-0..1 open_clip contract).
// 7-class one-vs-rest logistic, held-out T-113 battery mean AUC
// {gate['mean_auc_overall']} / within-group lift {gate['mean_within_group_lift']} ({gate['verdict']}),
// top-1 argmax CV acc {data.get('top1_argmax_acc_cv')}. Do not hand-edit; regenerate via
// ml/experiments/train_register_head.py + export_register_head_ts.py.
import type {{ StyleRegister }} from "@styleme/schema";

export const REGISTER_CLASSES: readonly StyleRegister[] = [
{chr(10).join(f'  "{c}",' for c in classes)}
];

/** Per-class logistic weights, [class][512] -> logit. */
export const REGISTER_HEAD_W: readonly (readonly number[])[] = [
{chr(10).join(rows)}
];

/** Per-class logistic intercepts, [class]. */
export const REGISTER_HEAD_B: readonly number[] = [
{chr(10).join(f'  {repr(float(b))},' for b in intercepts)}
];
"""
    OUT.write_text(ts)
    print(f"wrote {OUT} ({len(classes)} classes)")


if __name__ == "__main__":
    main()
