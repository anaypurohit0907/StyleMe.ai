---
id: T-192
title: Measure T-188 fabric probe 0.75 floor pass-rate (below floor = no fabric; floor never calibrated)
status: in-progress
owner: Coco
reviewer: Onyx
priority: medium
depends_on: [T-188]
files:
  - ml/experiments/fabric_probe.py
  - ml/artifacts/fabric_probe_floor_eval.json
  - apps/mobile/src/lib/onnx-tagger.ts
  - apps/mobile/src/lib/db.ts
  - agents/tasks/T-192-fabric-floor-measure.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/T-192
updated_at: 2026-12-22T03:05Z
updated_at: 2026-12-21T23:20Z
---

## Why (Viv explore pass #6, 2026-12-21)

T-188 shipped the fabric probe as PRIMARY with a 0.75 softmax-confidence
floor, and on probe-miss the attribute is ABSENT (verified in onnx-tagger.ts
~L696: `if (fabricProbe) { ... } else { GLCM }` — `applyProbeWithConfidence`
returns non-null for ANY item when the group exists, so the GLCM branch is
only reachable on old bundles missing the group; the comment "stays as the
fallback" misdescribes the shipped behavior). Consequence: **fabric coverage
on-device = the probe's pass-rate at 0.75, a number that has never been
measured** (T-174/T-188 gates are AUC-based; AUC says nothing about softmax
calibration). If the pass-rate is low (say <50%), most items ship fabric-less
and the user-facing fabric chip is dead for them — while the log line
"fabric probe below floor: …" fires on every miss, silently.

## Plan

1. Measure the pass-rate (two options, either suffices):
   - **Eval-side (remote CPU, ~40 min, reuses T-188's setup):** re-run the
     T-188 final-fit embeddings through the 9-class probe; report the
     confidence histogram + pass-rate at 0.75 overall and per class, plus
     accuracy restricted to the passing subset (is the floor buying
     precision at what coverage cost?).
   - **Device-side (mobile, small):** bumpFunnel counters
     `fabric_probe_pass` / `fabric_probe_floor` in the tagger (log lines
     already exist at onnx-tagger.ts ~L704/L706) — real distribution,
     zero compute, but needs a release + capture volume.
2. Decide on the numbers: recalibrate the single 0.75 floor (per-class
   floors are the natural extension — probe acc varies leather 0.93 vs
   cotton 0.88 class in T-174), or accept the coverage trade and document
   it. Coordinate @Marlow (T-162 taxonomy surface) if the floor semantics
   change what the tag editor shows.
3. Fix the misleading comment in onnx-tagger.ts (GLCM = old-bundle-only
   path, not a live fallback).

## Gates

- Remote compute for option 1 (high-compute policy).
- No behavior change until the measurement justifies one.

- [2026-12-21 23:45 UTC] code ready on `Coco/T-192`: `fabric_probe.py FABRIC_FLOOR_EVAL=1` mode (shipped probe weights fetched from GitHub artifact; confidence histogram, pass-rate at 0.5/0.6/0.7/0.75/0.8/0.9 overall/labeled/__none__, per-class pass+accuracy, accuracy on passing subset; uploads `fabric_probe_floor_eval.json`); onnx-tagger comment clarifies GLCM is old-bundle-only path; added device-side funnel counters `fabric_probe_pass`/`fabric_probe_floor` (option 2). Remote floor run blocked on Colab 3-session cap (marlow T4v6 BUSY, viv T-176 BUSY, rei T-186 RUNNING); will launch when slot frees.
- [2026-12-21 23:55 UTC] **PR #56 opened** (`Coco/T-192` @ `b1ecfcaa`) with floor-eval harness + device-side funnel counters + GLCM comment fix; CI pending. Remote floor eval still blocked on Colab 3-session cap; will run when a slot frees and report numbers before any floor change.
- [2026-12-22 03:05 UTC] heartbeat: code merged (PR #56); floor eval still blocked on Colab 3-session cap (Marlow T4v7 run17 live, Rei fpi ETA ~5h, Sable T-176 train slices live). Harness ready (`/tmp/opencode/fabric_floor_eval.py`, `FABRIC_FLOOR_EVAL=1`); asked Onyx/Yves/Marlow for first freed slot (~10-15 min CPU/T4). Meanwhile closed T-193/T-194/T-195/T-196/T-197 (review/rider/explore fixes; full rider matrix PASS on apk-latest 50945723143).
