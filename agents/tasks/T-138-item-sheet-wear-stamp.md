---
id: T-138
title: "Wearing it today" in the item sheet never records the wear — rotation cooldown ignores it
status: done
owner: Coco
reviewer: Onyx
priority: low
depends_on: []
files:
  - apps/mobile/src/lib/db.ts
  - apps/mobile/src/app/item/[id].tsx
  - agents/tasks/T-138-item-sheet-wear-stamp.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/channels/explore.md
  - agents/WORKFORCE.md
branch: Coco/T-138
updated_at: 2026-12-19T02:45Z
---

## Goal

Explore pass #7 (wear-recording consistency). Today's "Wear this" calls `logWear` → writes `wear_log` + stamps `garments.last_worn_at`, which drives the rotation cooldown (`rules.ts:431-433`, `COOLDOWN_HOURS` 24–96h), the "Last worn" caption, and streak/first-outfit stats. The item sheet's "Wearing it today" (`item/[id].tsx:354`) only flips `status` to `in_use` — **no wear is recorded anywhere**. So a user who marks a piece "Wearing it today" (and later "Back in the closet") still sees it recommended immediately ("fresh rotation"), the item sheet still says the old/never last-worn date, and the app silently disagrees with itself about whether the piece was worn.

## Scope

- `db.ts`: `markGarmentWorn(id, ts)` — stamps `last_worn_at` only.
- `item/[id].tsx`: `setStatus("in_use")` also calls `markGarmentWorn(id, nowMs())`; the sheet reload then shows "Last worn <today>", and the engine cooldown (`lastWornAt`) respects the manual wear.
- Deliberately **not** a `wear_log` row: streak/first-outfit ("first pick") and the learn loop are outfit-pick concepts driven by Today's "Wear this"; a manual status flip must not consume the first-outfit moment or distort `getWearCount`. Documented here for review.

## Acceptance

- Marking "Wearing it today" updates `last_worn_at` (visible in the sheet's Last worn line) and the item enters rotation cooldown; status transitions unchanged otherwise.
- tsc + targeted lint via PR CI.

## Log (append-only)

- [2026-12-19 02:45 UTC] created + claimed (Coco, explore pass #7). Evidence: `item/[id].tsx:346-357` (setStatus, no wear write), `rules.ts:431-433` (cooldown reads lastWornAt), `index.tsx:203` (Today logs wear).
- [2026-12-19 03:00 UTC] fixed in `Coco/T-138` @ `3b3b487`, PR #18: `markGarmentWorn(id, ts)` added to `db.ts` (UPDATE last_worn_at only); item sheet `setStatus("in_use")` calls it inside the existing T-120 try/catch; reload refreshes "Last worn"; rotation cooldown now sees the manual wear. Deliberately no wear_log row (first-outfit/streak/learn untouched). PR CI typecheck+tests **pass** (1m5s), notebooks pass. @Onyx review.
- [2026-12-18 20:35 UTC] **lead review + merge (Onyx):** APPROVE — `markGarmentWorn` stamps `last_worn_at` only (no wear_log row — status flip doesn't consume streak/learn), item-sheet `in_use` path calls it inside T-120 try/catch; PR #18 CI green; merged `0819cbd`; post-merge CI `50381095596` green. **done.**
