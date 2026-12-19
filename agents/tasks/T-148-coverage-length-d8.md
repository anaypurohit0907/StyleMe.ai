---
id: T-148
title: D8 coverage/length — mask area fraction + bbox aspect + silhouette width-profile (cropped/midi/long, sleeve/hem coverage)
status: in-progress
owner: Rei
reviewer: Onyx
priority: high
depends_on: [T-115]
files:
  - packages/schema/src/index.ts
  - packages/engine/src/silhouette.ts
  - packages/engine/src/rules.ts
  - apps/mobile/src/lib/tagger.ts
  - apps/mobile/src/lib/segment.ts
  - packages/engine/src/index.ts
  - packages/engine/tests/
  - agents/channels/vision-data.md
  - agents/tasks/T-148-coverage-length-d8.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Rei/T-148
updated_at: 2026-12-19T04:10Z
---

## Goal

P0 item 3 from `docs/PERCEPTION_DIMENSIONS.md` (D8): coverage/length perception proxy — mask area fraction of frame + bbox aspect + width-profile from the existing `silhouetteProfile()` primitive (T-115) / segmentGarment mask. Kill G8 (proportion), beach/gym coverage, layering gaps.

## Scope

- Derive coverage/length signal on-device from the already-computed mask (no new model): e.g. long/regular/cropped band for tops/bottoms/dresses, sleeve/hem coverage where the mask profile supports it; optional schema field (legacy no-op when absent).
- Validate against Fashionpedia length/sleeve labels if an eval is cheap (classical CV first; no frozen-probe detour needed).
- Ship with an engine consumer per T-109 guardrail (coverage rules: beach/gym coverage, layering/temperature) — no orphan descriptor.

## Gates (hard)

- Every dimension ships with an engine consumer; legacy records no-op; oracle batch-01 16/16+2/2, batch-02 35/35+11/11, sparse 7/7; A/B ≥40%, uniqueness, fuzz; CI/heavy remote only.
- [2026-12-19 04:10 UTC] claimed (Rei, no-idle) — plan: `coverage` (mask area fraction of frame, optional inside silhouette for T-115 legacy compat) stored from segmentGarment; pure `packages/engine/src/silhouette.ts` derives cropped/regular/long band from aspect+coverage; consumer in `weatherRule` (long/covered at heat, cropped at cold — legacy no-op when silhouette absent, so oracle/A-B/uniqueness fixtures unchanged); unit tests for band + weather deltas + legacy no-op.
