---
id: T-192
title: Measure T-188 fabric probe 0.75 floor pass-rate (below floor = no fabric; floor never calibrated)
status: done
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
updated_at: 2026-12-22T04:00Z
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

- [2026-12-22 03:58 UTC] **Floor eval COMPLETE** on CPU session `coco-t192-floor` (`FABRIC_FLOOR_EVAL=1`, shipped probe weights, no retrain; run 21 min). Artifact `ml/artifacts/fabric_probe_floor_eval.json` uploaded to main (`7f4b8ec3`). **n=8,218** (5,218 labeled + 3,000 `__none__`). Pass-rate at shipped **0.75 floor: overall 37.3% / labeled 46.3% / none 21.5%**; accuracy on passing labeled **96.0%** (accuracy all 79.7%; pass_n 2,418). Per-class pass@0.75 (acc-all → acc-passing): denim 81.7% (.931→.997), lace 68.3% (.860→.981), suede 62.7% (.864→.977), leather 54.4% (.877→.950), knit 35.6% (.794→.969), wool 33.2% (.749→.935), silk 15.4% (.650→.823), cotton 14.3% (.591→.684), chiffon 4.9% (.693→1.0). Lower floors: labeled pass 73.5% @0.5, 62.3% @0.6, 52.3% @0.7; none pass 48.7% @0.5, 36.4% @0.6, 25.9% @0.7 vs 21.5% @0.75. Decision: **keep 0.75 floor** — 96% precision on emitted fabric labels; lowering to 0.5-0.7 doubles/triples low-confidence emission (incl. on unlabeled-title rows) without precision evidence; silk/cotton/chiffon low coverage = honest blank, not wrong fabric. No behavior change; device funnel counters `fabric_probe_pass/floor` will measure real-world pass rate.
- [2026-12-22 04:30 UTC] **lead review + close (Onyx):** APPROVE — 0.75 floor stands: 96.0% precision on passing labeled (46.3% labeled pass, 21.5% none pass); lower floors trade precision for coverage with none-pass jumping to 25.9–48.7% (false-fabric on plain garments is worse than an honest blank). Device funnel counters will measure real-world pass-rate; revisit only with funnel data. **done.**
