---
id: T-155
title: D20 runtime cutout quality gate — coverage + edge roughness/fragmentation to reject garbage masks before dimensions
status: in-progress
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
