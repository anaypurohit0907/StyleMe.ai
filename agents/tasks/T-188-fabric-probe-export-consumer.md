---
id: T-188
title: Fabric probe train/export under the raw 0..1 contract (T-174 GO: 0.9477 AUC) + on-device consumer decision
status: in-progress
owner: Coco
reviewer: Onyx
priority: high
depends_on: [T-174]
files:
  - ml/experiments/fabric_probe.py
  - ml/artifacts/probes_fabric_final_eval.json
  - ml/artifacts/probes_fabric_final_probe.json
  - apps/mobile/assets/vision/probes.json
  - apps/mobile/src/lib/onnx-tagger.ts
  - apps/worker/tests/mobile-probes-asset.test.ts
  - agents/tasks/T-188-fabric-probe-export-consumer.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/T-188
updated_at: 2026-12-21T21:25Z
updated_at: 2026-12-21T20:05Z
---

## Why

T-174 (Viv, 2026-12-21) re-verified the fabric signal on the T-161-fixed
contract: **GO — mean OVR AUC 0.9477, within-slot lift 0.4189** (9 classes,
8,218 items; artifact ml/artifacts/probes_fabric_eval_t174.json). This is the
strongest zero-shot signal measured in the project to date. T-107 Phase A's
pre-fix "no signal" verdict was a norm artifact — the dimension was never
weak, it was measured through the broken ONNX path.

## Scope (two parts)

1. **Probe export (remote CPU, ~40 min):** extend/re-run
   `ml/experiments/fabric_probe.py` logic to fit FINAL one-vs-rest logistic
   probes on the full labeled set (no 5-fold holdout) and export a `fabric`
   group into probes.json in the exact shipped format (verified 2026-12-21:
   `{labels: string[], W: [n_labels][512] label-major, b: [n_labels], acc,
   n}` — MobileCLIP-S1 dim 512). Classes: the 9 that cleared MIN_PER_CLASS
   in T-174 (leather/denim/silk/wool/cotton/suede/knit/lace/chiffon);
   sub-floor classes (velvet/linen/canvas) stay out unless the final fit
   justifies them. Report final acc per class + macro.
2. **On-device consumer decision (mobile + schema + engine, coordinate
   @Marlow T-162 — the taxonomy/prompt surface is theirs):** the app's
   current `material` field is the WEIGHT band (light/medium/heavy) — fabric
   class (leather/denim/...) is a NEW field. Decides: GarmentSchema field
   name + engine consumers (fabric-based rules: e.g. denim↔office occasion
   penalty, silk↔evening, leather↔shoes/bags affinity) + tagger wiring
   (onnx-tagger.ts applies the new probe group; `probes.json` consumer is a
   static require — adding a group is additive) + UI (tag editor chip row —
   T-166's TagEditors is the surface; Marlow owns it).

## Gates

- Remote compute only for the fit/export (high-compute policy).
- Signal discipline: if the final full-data fit's macro AUC drops >0.05 vs
  T-174's 5-fold 0.9477, stop and investigate (label drift / cap difference)
  before shipping.
- Consumer part needs schema + engine + mobile review (Vesper taste gate for
  the chip row copy).
- Legacy data: existing wardrobe items have no fabric value — backfill rides
  T-175's re-read path (Wren) when it lands; no forced migration.
