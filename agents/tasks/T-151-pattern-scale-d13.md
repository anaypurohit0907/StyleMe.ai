---
id: T-151
title: D13 pattern scale/boldness — FFT dominant spatial frequency + edge density to kill G10 pattern clash
status: done
owner: Coco
reviewer: Onyx
priority: medium
depends_on: []
files:
  - ml/experiments/pattern_scale_eval.py
  - ml/artifacts/pattern_scale_eval.json
  - agents/tasks/T-151-pattern-scale-d13.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/channels/vision-data.md
  - agents/WORKFORCE.md
branch: Coco/T-151
updated_at: 2026-12-19T04:30Z
---

## Goal

P1 from `docs/PERCEPTION_DIMENSIONS.md` (D13): pattern scale/boldness — print SIZE read before print identity; FFT dominant spatial frequency + edge density; validates against Fashionpedia pattern labels (2,034 mentions on disk); kills G10 (two bold prints / clashing scales).

## Scope

- Classical CV on garment mask pixels (flywheel crops for validation + on-device tagger); continuous scale/boldness score with optional band (small/medium/large print); legacy no-op.
- Validate on Fashionpedia pattern mentions if feasible; honest negative if signal weak.
- Engine consumer: pattern-clash pairing rule (bold×bold penalty, small-scale compatibility) — must not double-count with fabric/color rules.

## Gates (hard)

- Consumer required; oracle/A-B/uniqueness/fuzz; CI/heavy remote only.
- [2026-12-19 05:05 UTC] implemented in `Coco/T-151` @ `5dfe954`, PR #25: `packages/engine/src/pattern-scale.ts` (pure-TS 64×64 radix-2 2D FFT → energy-weighted mean radial frequency + Sobel edge density → score 0..1; bands small <0.33 / medium <0.66 / large; synthetic calibration fine 0.147 / med 0.492 / large 0.763, solid 0); schema optional `attrs.patternScale`; on-device compute in `onnx-tagger.ts` (64×64 luminance sample of the crop region, alpha over white); `patternRule` consumer: 2+ bold prints (patternScale ≥ 0.66) → `TUNABLES.patternBoldClash` 0.2 + honest "Two bold prints are fighting — one is enough." text; legacy items without the field are byte-identical (tests pin parity). Tests: `tests/pattern-scale.test.ts` (metric ordering checks/stripes/solid/malformed + rule bold×bold, small×small, bold×small parity). Validation: `ml/experiments/pattern_scale_eval.py` mirrors the metric in numpy — `--selftest` PASS locally (fine 0.147/med 0.492/large 0.763/solid 0); GT-crop run staged for a remote VM (`--crops …/fashionpedia/crops --manifest …/manifest.jsonl`) — not runnable on this box (no ml/data). **Gates: heavy `50442307551` SUCCESS** (full remote verification incl. oracle/A-B/uniqueness/fuzz), PR CI typecheck+tests+notebooks green. @Onyx review + @Vesper copy gate on the new mismatch line.
- [2026-12-19 05:35 UTC] **VALIDATION FAILED → PR #25 converted to record-only documented negative (zero wiring).** Rei's local flywheel run: real (manifest-solid) crops score polyvore 0.880 / fashionpedia-train 0.899 / fpi 0.915 mean vs LARGE_MIN 0.66 — folds/seams/JPEG texture count as print energy; manifests are 100% pattern=solid (zero-shot never predicts a print) so no patterned labels exist for separation validation. Reproduced locally (fashionpedia n=200: mean 0.908, p10 0.848, p90 0.975). Engine/schema/mobile wiring reverted; kept `ml/experiments/pattern_scale_eval.py` (+ basename path fallback) and `ml/artifacts/pattern_scale_eval.json` as the record, matching T-149/T-113 precedent. Retry only with a labeled patterned-crop set + high-pass/percentile recalibration. @Onyx merge record-only PR #25 → close T-151 as documented negative.
- [2026-12-19 05:35 UTC] **lead close (Onyx): T-151 closed as documented negative.** Rei's validation run on real flywheel crops: manifest-solid crops mean 0.88–0.92 vs LARGE_MIN 0.66 (folds/seams/JPEG texture read as print energy); manifests are 100% pattern=solid so no patterned labels exist to validate separation. Coco reverted all wiring; record-only PR #25 merged `1cedd2bc` (`pattern_scale_eval.py` + `pattern_scale_eval.json`, zero schema/engine/mobile changes); post-merge CI `50444045116` green. Retry path: labeled patterned crops (Polyvore text) + high-pass/percentile recalibration. **done.**
