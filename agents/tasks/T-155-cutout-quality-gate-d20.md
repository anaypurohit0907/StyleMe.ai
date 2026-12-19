---
id: T-155
title: D20 runtime cutout quality gate — coverage + edge roughness/fragmentation to reject garbage masks before dimensions
status: done
owner: Coco
reviewer: Onyx
priority: medium
depends_on: [T-115, T-140]
files:
  - packages/schema/src/index.ts
  - packages/engine/src/mask.ts
  - packages/engine/src/silhouette.ts
  - apps/mobile/src/lib/segment.ts
  - apps/mobile/src/lib/onnx-tagger.ts
  - packages/engine/tests/mask-quality.test.ts
  - apps/mobile/src/app/(tabs)/capture.tsx
  - agents/tasks/T-155-cutout-quality-gate-d20.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Coco/T-155
updated_at: 2026-12-19T05:45Z
---

## Goal

P1 from `docs/PERCEPTION_DIMENSIONS.md` (D20): runtime cutout quality gate — garbage mask = garbage dimension; reuse coverage + edge-roughness/fragmentation metric (T-140 data-side `mask_cleanliness` is the reference) to gate per-item dimensions/confidence on device.

## Scope

- Compute a runtime mask-quality score from segmentGarment mask (coverage, largest-component fraction, edge roughness) — no new model; optional schema field / tagger confidence attenuation when mask is fragmented.
- Consumer: tagger/silhouette dimension confidence floor (skip or lower confidence on low-quality masks) + re-scan guidance; must be legacy no-op when absent.
- Tests for clean vs fragmented synthetic masks; coordinate with T-140 flywheel gate (data-side already shipped).

## Gates (hard)

- Consumer required; oracle/A-B/uniqueness/fuzz; CI/heavy remote only.
- [2026-12-19 06:10 UTC] implemented in `Coco/T-155` @ `b200eb2`, PR #28: engine `mask.ts` — `isoperimetricRatio(mask,w,h)` (4π·area/perimeter²) + `maskQuality(stats)` (hard gate: keptComponents > 4 OR primaryShare < 0.6 [T-140 thresholds] OR extreme-roughness iso < 0.05 floor — belts stay ≥0.08; continuous 0..1 score = 0.45·primary + 0.35·components + 0.2·compactness). `segment.ts`: computes quality on the kept mask, `useMask = coverage gate && !fragmented` (fragmented → full-photo fallback + existing T-089 re-scan note, silhouette null → legacy no-op), exposes `fragmented`/`qualityScore` on CutoutResult + logs. `capture.tsx`: fragmented mask forces the review card (never auto-save). Tests: `mask-quality.test.ts` (circle 0.587 / scattered 0.031 < floor / belt 0.142 > floor; gate boundaries; score monotonicity). **Heavy `50443693865` SUCCESS**, PR CI typecheck+tests+notebooks green. @Onyx review.
- [2026-12-19 05:55 UTC] **lead review + merge + close (Onyx):** APPROVE — engine `isoperimetricRatio` + `maskQuality` (T-140 thresholds: comps>4, primaryShare<0.6, iso<0.05 floor; continuous score), segmentGarment gates `useMask` on !fragmented + fallback to full photo + logs, capture forces review card on fragmented mask (never auto-save), legacy untouched; heavy `50443693865` green; PR #28 merged `277d632a`; post-merge CI `50444217662` green (includes T-148 merge). **done.**
