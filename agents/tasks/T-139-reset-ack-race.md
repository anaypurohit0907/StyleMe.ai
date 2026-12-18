---
id: T-139
title: Reset ack can clear a newer pending learning reset — compare-and-clear the pending key (T-130 follow-up)
status: in-progress
owner: Rei
reviewer: Onyx
priority: low
depends_on: [T-130]
files:
  - apps/mobile/src/lib/sync-queue.ts
  - agents/tasks/T-139-reset-ack-race.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/channels/ops-infra.md
branch: Rei/T-139
updated_at: 2026-12-19T03:15Z
---

## Goal

Floating review of T-130 (`2244be7`/merged `5b617d3`): `drain()` reads `pendingReset = metaGet(PENDING_RESET_KEY)` at start, sends `resetPrefs`, and on ack unconditionally does `metaSet(PENDING_RESET_KEY, "")`. If the user taps "Reset what I've learned" again while the first reset request is in flight (enqueueLearningReset writes a new timestamp), the in-flight drain's ack clears that newer pending reset — the second reset never reaches the worker (local reset only; worker shadow could keep any learn applied between). Low-frequency, but the fix is a compare-and-clear: remember the exact pending value sent, and in the serialized ack only clear when `metaGet(PENDING_RESET_KEY) === pendingReset`.

Fix in `sync-queue.ts` only; no API change. Verify via remote heavy (mobile typecheck/lint + suites).

## Log (append-only)

- [2026-12-19 03:15 UTC] created + claimed (Rei, floating review of T-130).
