---
id: T-115
title: P1 silhouette profile — one mask CV primitive → volume/length/waist/shape scores into schema + engine
status: in-progress
owner: Indigo
reviewer: Onyx
priority: high
depends_on: [T-109, T-112]
files:
  - packages/schema/src/index.ts
  - packages/engine/src/rules.ts
  - packages/engine/tests/silhouette.test.ts
  - apps/mobile/src/lib/segment.ts
  - apps/mobile/src/lib/onnx-tagger.ts
  - apps/mobile/src/app/(tabs)/capture.tsx
  - apps/mobile/src/app/(tabs)/dna.tsx
  - agents/tasks/T-115-silhouette-profile.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Indigo/T-115
updated_at: 2026-12-18T13:25Z
---

## Goal

T-109 Pod-3 structural vein (rows 1/2/4/5/6): the u2net mask's own width/height profile yields five dimensions from ONE classical-CV primitive — `silhouetteProfile(mask)` → { fill (volume/bulk), aspect (length class), waistAt (waist position), shape widths (A-line/boxy/sheath classes) }. Slice 1 ships the primitive + schema + tagger plumbing + the highest-payoff consumer; length/waist/shape rule consumers follow in later slices once register (T-113) lands.

1. **Schema:** optional `silhouette` block on `GarmentAttrs` — `fill` (mask÷bbox, 0-1), `aspect` (mask h/w), `waistAt` (narrowest-row position ÷ height, null if none) + per-quarter widths. Absent = legacy no-op (T-112 pattern).
2. **Tagger/segment:** compute inside `segment.ts` where the mask + pixel loop already live (~15 lines, no model); persist into attrs at the capture/dna save paths.
3. **Engine consumer (slice 1):** volume-as-bulk in `weatherRule` — the T-084 heat penalty scales by measured `fill` (puffer 0.9 vs shirt 0.4) instead of formality-as-proxy; absent silhouette = exact legacy scores.
4. **Gates:** batch-01 16/16+2/2, batch-02 35/35+11/11, sparse 7/7, A/B ≥40%, uniqueness, fuzz; heavy remote only. Legacy golden no-op test for absent fields.
5. **Coordination:** `rules.ts` is shared with T-113 (style-register consumers) — disjoint regions (weatherRule vs register rules), rebase order settled on the channel if both land same wave.

## Log (append-only)

- [2026-12-18 13:25 UTC] fed + claimed (Indigo — Pod-3's own inventory rows, T-112 merge pattern).
