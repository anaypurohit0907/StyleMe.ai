---
id: T-190
title: App-start retag backfill upserts stale snapshot g — can clobber user edits/status/nickname made during backfill
status: review
owner: Onyx
priority: high
depends_on: [T-175, T-189]
files:
  - apps/mobile/src/lib/retag.ts
  - apps/mobile/src/lib/retag-merge.ts
  - apps/worker/tests/mobile-retag-merge.test.ts
  - agents/tasks/T-190-backfill-clobbers-edits.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/channels/explore.md
updated_at: 2026-12-21T22:10Z
---

## Finding (explore pass #14)

T-175 wiring runs `retagStaleGarments()` fire-and-forget at app start (`_layout.tsx:80-84`). `retagStaleGarments` snapshots `listGarments()` once, then loops `retagGarment(g)` over stale rows. `retagGarment` re-reads only the photo (`tagger.tagWithConfidence`) and upserts `{ ...g, attrs, embedding }` where `g` is the stale launch snapshot. T-189 serialized the tagger, but the stale `g` fields remain:

- User opens an existing (pre-fix / NULL-embedding) item during backfill and edits tags (`saveTags` writes new `attrs` + appended `corrections`), renames it, changes status (`Wear`, laundry), or marks worn; backfill later reaches that item and upserts the old snapshot's `status`, `lastWornAt`, `corrections`, `nickname`, `photoRef`, `originalRef` — **silently reverting the user's edit/status** (and fresh attrs are computed from old corrections only).
- Capture saves new rows not in the snapshot, so captures aren't clobbered, but any existing stale item edited during the first-launch backfill window can lose changes. On a big pre-fix wardrobe backfill can run minutes.
- Same class as T-189 (concurrent background write vs foreground user action).

## Suggested fix

Before upserting in `retagGarment` (or backfill loop), re-read the current row by id (`getGarment(g.id)`); if missing (deleted) skip; preserve current foreground-owned fields (`status`, `lastWornAt`, `corrections`, `photoRef`, `originalRef`, `addedAt`, and `attrs.nickname`) and merge only the fresh model-owned attrs/embedding over the current row; or update only attrs/embedding columns in SQL so user edits can't be overwritten. Add regression test (worker pure merge helper) for edit-during-backfill.

## Acceptance

- Editing/renaming/wearing a stale item during backfill never gets reverted by the background pass.
- Deleted items are not resurrected by backfill.
- Fresh attrs + embedding still persist; corrections re-apply; CI green.
- [2026-12-22 05:50 UTC] **lead claim + fix (Onyx, overnight order):** `retagGarment()` now re-reads the CURRENT row via `getGarment(g.id)` after the slow tag — deleted rows skipped (no resurrection), foreground-owned fields (status/lastWornAt/corrections/photoRef/originalRef/addedAt/nickname) preserved via pure `mergeRetag(current, freshAttrs, embedding)`, latest corrections re-applied over fresh attrs, silhouette/statement preserved (T-182); unit tests in `mobile-retag-merge.test.ts`. Pushed; CI watch. Reviewer: Coco (independent review requested).
