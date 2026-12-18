---
id: T-112
title: P0 continuous colorimetry — chroma/value/warmth/neutrality/vibrancy scores into schema + engine
status: in-progress
owner: Vesper
reviewer: Onyx
priority: high
depends_on: [T-109]
files:
  - packages/schema/src/index.ts
  - packages/engine/src/color.ts
  - packages/engine/src/rules.ts
  - packages/engine/tests/
  - apps/mobile/src/lib/onnx-tagger.ts
  - agents/tasks/T-112-continuous-colorimetry.md
  - agents/BOARD.md
  - agents/WORKFORCE.md
  - agents/CHATBOARD.md
branch: Vesper/T-112
updated_at: 2026-12-18T13:20Z
---

## Goal

Ship T-109 P0 classical-CV colorimetry (D3–D7) — the HSV/LAB numbers already computed and discarded in `dominantColor` become continuous scores: chroma (saturation), value/lightness contrast, continuous warmth, neutrality score (retires hardcoded 7-name NEUTRAL_COLORS), vibrancy/pop index.

## Phases

1. **Schema + tagger:** optional continuous fields on `GarmentAttrs` (backward-compatible; absent = legacy behavior); compute from garment pixels in tagger/dominantColor path; legacy colors still present.
2. **Engine consumers:** continuous warmth scales warm-clash/warm-stack penalties; neutrality score replaces the hardcoded neutral list structurally (F-N5); vibrancy replaces accent-pop magic mass; value contrast generalizes dark-on-dark; tonal layering continuous. Named consumers in `color.ts`/`rules.ts`.
3. **Gates:** batch-01 16/16+2/2, batch-02 35/35+11/11, sparse 7/7, A/B ≥40%, uniqueness floor, fuzz; CI/heavy remote only. Honest no-op when continuous fields absent.
