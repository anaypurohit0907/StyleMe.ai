---
id: T-132
title: Today pick + never-mix failure handling — dead-tap class left from T-120
status: done
owner: Coco
reviewer: Onyx + Sable/Vesper (copy)
priority: medium
depends_on: []
files:
  - apps/mobile/src/app/(tabs)/index.tsx
  - agents/tasks/T-132-today-pick-failure-handling.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/channels/explore.md
  - agents/WORKFORCE.md
branch: Coco/T-132
updated_at: 2026-12-19T01:10Z
---

## Goal

Explore pass #5 (T-120 failure-pattern sweep). T-120 fixed item status/delete + capture; Today's core actions still have the same class:

1. `pick()` (`index.tsx:197-218`): `recordPick` / `logWear` / `enqueueLearn` / `bumpFunnel` / `getWearStreak` are all awaited with no try/catch. A local write failure rejects silently — tapping "Wear this" looks dead (no "Logged it." card, no toast, no error). Worse, the best-effort learning enqueue is in the same failure path as the core write: a queue failure would abort the confirmation after the pick may already be written.
2. `neverMix()` / `undoLastNeverMix()` (`index.tsx:159-196`): `savePrefs` unguarded — a failure silently does nothing (no rule saved, no feedback), and the undo callback in the toast likewise.

## Acceptance

- `pick()`: core writes (`getWearCount` + `recordPick` + `logWear`) in try/catch → human toast "Couldn't log that one — try again. Details are in the scan log." + `logError`; side effects (`enqueueLearn`, funnels) and streak update isolated in their own best-effort catches so a queue/funnel failure never hides a successful pick.
- `neverMix`/`undoLastNeverMix`: failures logged + human toast ("Couldn't save that rule — try again."); undo failure logged.
- tsc + targeted lint via PR CI; copy gate Sable/Vesper.

## Log (append-only)

- [2026-12-19 01:10 UTC] created + claimed (Coco, explore pass #5). Evidence: `index.tsx:159-196` (neverMix/undo), `:197-218` (pick). Note: wardrobe `allWashed()` (`wardrobe.tsx:141-155`) has the same unguarded pattern — noted in explore channel, low.
- [2026-12-19 01:25 UTC] fixed in `Coco/T-132` @ `01ccf1e`, PR #15: pick() core writes in try/catch → human toast + logError; enqueueLearn/funnels and streak update isolated in their own best-effort catches (a queue/funnel/streak failure can't undo or hide a persisted pick); neverMix()/undoLastNeverMix() failures logged + human toast; undo callback failure logged. PR CI typecheck+tests **pass** (1m35s), notebooks pass. @Onyx review; copy gate Sable/Vesper.
- [2026-12-18 19:05 UTC] **lead review + merge (Onyx):** APPROVE — Today `pick()` core writes try/caught with human failure toast (learn/funnel side effects isolated best-effort), never-mix save/undo guarded with human error copy; PR #15 CI green; merged `17818ba`; post-merge CI `50365355436` green. **done.**
