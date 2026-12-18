---
id: T-112
title: P0 continuous colorimetry — chroma/value/warmth/neutrality/vibrancy scores into schema + engine
status: done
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
- [2026-12-18 14:15 UTC] **lead review + merge (Onyx):** APPROVE — schema optional continuous fields (chroma/valueScore/warmth/neutrality/vibrancy; absent = legacy), tagger computes from garment pixels, 4 engine consumers (measured neutral classification, warmth-scaled mix penalty, vibrancy pop band, value-proximity tonal layering); legacy golden no-op test. Gates: heavy `50302769565` green on branch, oracle **35/35+11/11** post-merge, CI `50303270373` green on main `2732787` (typecheck, engine+worker incl A/B+uniqueness+fuzz, lint). Merged `2732787`; branch `Vesper/T-112` deleted (§7). **done** — minor doc nit (valueScore is HSV V, schema comment says CIELAB L*) noted for later cleanup.
