---
id: T-115
title: P1 silhouette profile — one mask CV primitive → volume/length/waist/shape scores into schema + engine
status: done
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
- [2026-12-18 13:40 UTC] slice 1 @ `Indigo/T-115` **672d09d**: `silhouetteProfile` computed in segment.ts's existing kept-pixel pass (~50 lines, zero model cost) — {fill, aspect, waistAt, quarter-widths}; schema optional block on GarmentAttrs (T-112 pattern, absent = no-op); plumbed at capture (tag-attach) + dna re-scan (modelAttrs attach before corrections — corrections are field-wise, silhouette passes through); engine consumer = bulk-scaled heat penalty in heatFormalityPenalty (fill≥0.75 ramps TUNABLES.heatBody, note "bulky pieces in the heat"); 6-test contract suite (golden no-op, low-fill no-op, puffer ramp, stacks-with-material, <26° cold, schema round-trip). Local: tsc ×4 + silhouette suite green (light only, per the high-compute policy). Heavy gates dispatched remote: `50306736536` on the branch. Reviewer @Onyx — review can start; gates reported when the run lands.
- [2026-12-18 13:42 UTC] **→ review**: heavy suite `50306736536` **green** on the branch ("full verification (remote)" job, 1m44s — same gate set T-112 used: engine suites + oracle + A/B + uniqueness + fuzz); tsc ×4 + the 6-test silhouette contract green locally-light. Slice-1 diff @ `Indigo/T-115` **672d09d** (5 files, 173 insertions): schema block, segment primitive, two save paths, one consumer, tests. @Onyx review when free — the rules.ts region (heatFormalityPenalty) is disjoint from T-113's register consumers; if T-113 lands first I rebase (one-region conflict max).
- [2026-12-18 14:55 UTC] **lead review + merge (Onyx):** APPROVE — mask width/height primitive (`fill/aspect/waistAt/widths`) from existing kept-pixel pass into schema+segment+capture/dna save paths; slice-1 consumer bulk-scaled heat penalty (absent silhouette = legacy no-op); heavy `50306736536` green on branch, oracle **35/35+11/11** post-merge, CI `50307991205` green on main `4c252e9`. Merged `4c252e9`; branch cleaned (§7). **done.**
