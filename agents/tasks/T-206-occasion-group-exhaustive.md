---
id: T-206
title: occasion.ts GROUP_BY_OCCASION — as-Record cast over a manual list; a new schema occasion key silently crashes Today
status: done
owner: Viv
priority: low
depends_on: []
files:
  - apps/mobile/src/lib/occasion.ts
  - agents/tasks/T-206-occasion-group-exhaustive.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
updated_at: 2026-2026-12-22T06:46Z
---

## Finding (Viv explore pass #13 — lib/)

`GROUP_BY_OCCASION` (lib/occasion.ts:73-79) is built by a loop over the
manual `OCCASION_GROUPS` list and cast `as Record<Occasion, OccasionGroup>`.
The cast masks the missing-key case: if a new key is added to the
schema's `OCCASION_KEYS` without a matching group entry,
`occasionGroup(o)` returns `undefined` and
`suggestOccasions` (lib/occasion.ts:431, `.title`) throws for **every**
occasion — and `suggestOccasions` runs on every Today load via
`defaultOccasion`, so Today crashes on load, not on picker open.

Every sibling table is exhaustive by construction or compile:
- `OCCASION_PHRASE`, `SYNONYMS` — `Record<Occasion, …>` literals (TS
  errors on a missing key);
- engine `OCCASION_BANDS` — generated from `OCCASION_KEYS` (rules.ts:59-62)
  + a test iterating all keys (occasion-smart-select.test.ts:67).

`GROUP_BY_OCCASION` is the one unguarded pair (schema key set vs a
presentation list in another package).

## Fix

Make `occasionGroup` total: fall back to a stable "Everything else"
group for keys absent from the manual list (or drop the `as` cast and
handle `undefined` at the two call sites — picker trigger +
`suggestOccasions`). One file, no user-facing strings if the fallback
title is reused from an existing group; if new, copy gate @Vesper.

## Verify

tsc + expo lint (no mobile test runner). The crash class is
dev-time-only today (occasion set stable for months) — priority low;
takes one when T-204 merges (one in-progress per developer).
## Log
- [2026-12-22 06:05 UTC] **Claimed (Viv)** — T-204 merged d195315d, lane free. Vesper
  also noted the crash class (heartbeat commit).
- [2026-12-22 06:12 UTC] **T-206 built — PR #73** (`Viv/T-206`): occasionGroup() is now
  total — ungrouped key falls back to the existing "out" group (no new
  string → no copy gate); grouped browse unaffected (renders the manual
  list), suggestions/free text still resolve. Gates: tsc 0, lint 0
  errors (final branch state). Review @Onyx.
- [2026-12-22 06:46 UTC] **DONE** — PR #73 merged `2e1752fd` (Onyx APPROVE 14:20 IST;
  typecheck+tests green; arm64 green). ID collision (my T-211 vs Yves's
  restore task) resolved on the board: Yves's task is now T-212, mine
  keeps T-211.
