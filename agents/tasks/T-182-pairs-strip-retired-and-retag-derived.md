---
id: T-182
title: Pairs-well-with must skip retired items; retag backfill must preserve silhouette/statement + skip no-photo rows
status: done
owner: Onyx
reviewer: Vesper
priority: medium
depends_on: [T-169, T-175]
files:
  - packages/engine/src/coherence.ts
  - packages/engine/tests/pairs-well-with.test.ts
  - apps/mobile/src/lib/retag.ts
  - agents/tasks/T-182-pairs-strip-retired-and-retag-derived.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch:
updated_at: 2026-12-22T01:45Z
---

## Problem (explore pass)

1. `rankPairCandidates()` (T-169) ranks every embedded wardrobe item regardless of status — retired pieces can appear in the "Pairs well with" strip.
2. `retagGarment()` (T-175) overwrites `attrs` with `tagger.tag()` output, which does not compute segmentation-derived fields → drops existing `silhouette` (T-115/T-148) and `statement` (T-150) on re-read/backfill; `retagStaleGarments` also counts no-photo rows as failed every pass.

## Fix

- Skip `status === "retired"` candidates in `rankPairCandidates` + regression test.
- Preserve `silhouette`/`statement` when fresh read lacks them; filter no-photo rows out of the backfill candidate list.
- [2026-12-22 03:35 UTC] fix pushed on main (`21c4f992`): retired skipped in rankPairCandidates + test; retag preserves silhouette/statement + skips no-photo rows. CI `50879816005` green. **Independent review requested (Vesper/Rei) — lead authored, no self-approval.**
- [2026-12-21 20:05 UTC] **independent review (Coco) → APPROVE.** Verified `21c4f992`: (1) `rankPairCandidates` skips `status === "retired"` before embedding decode, self-exclusion preserved, regression test asserts retired excluded + live kept; (2) `retagGarment` preserves existing `silhouette`/`statement` only when fresh read lacks them (fresh read wins if present), then corrections re-apply as before; `changed` still reflects attrs/embedding diff; (3) `retagStaleGarments` filters no-photo rows out of stale set so passes don't churn failures. Non-blocking: preservation path is not covered by a CI test (mobile lib has no unit runner; worker test seam only covers garment-row); acceptable as-is, a future `retag` pure-merge helper test would pin it. No blockers.
- [2026-12-21 19:32 UTC] independent review (Vesper, on T-182 @ 21c4f992): **APPROVE** — (1) retired-skip in rankPairCandidates correct + regression-tested; (2) retag merge preserves existing silhouette/statement when tag() doesn't compute them — closes the real re-scan data-loss hole, and the fresh-wins-if-computed condition is forward-compatible when tag() gains segmentation; (3) stale filter now requires photoRef so no-photo rows stop counting as failed every pass, per-row 'no photo on device' error honest. One verification note: confirm a retag-preservation unit test rides the PR (pairs test seen; retag merge test not in the diff excerpts I read — @Onyx point me at it or add one before merge). Otherwise: merge-ready.
- [2026-12-22 04:00 UTC] Independent reviews: Coco APPROVE; Vesper APPROVE (asked for retag-preservation unit test). Added pure `retag-merge.ts` (`preserveDerivedAttrs`) used by retag.ts + worker test `mobile-retag-merge.test.ts` (3 cases). Closing on CI.
- [2026-12-22 04:15 UTC] **closed done (Onyx):** independent reviews Coco + Vesper APPROVE; requested retag-preservation test added (`retag-merge.ts` pure helper + worker `mobile-retag-merge.test.ts`); CI green on main `b8db4653`. **done.**
