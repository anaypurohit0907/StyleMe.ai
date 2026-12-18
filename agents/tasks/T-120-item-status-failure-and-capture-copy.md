---
id: T-120
title: Item-sheet status/delete failure handling + capture raw error copy
status: done
owner: Rei
reviewer: Onyx
priority: low
depends_on: []
files:
  - apps/mobile/src/app/item/[id].tsx
  - apps/mobile/src/app/(tabs)/capture.tsx
  - agents/tasks/T-120-item-status-failure-and-capture-copy.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/channels/mobile-ux.md
branch: Rei/T-120
updated_at: 2026-12-18T16:05Z
---

## Goal

No-idle explore pass findings (stranger failure paths):

1. `item/[id].tsx`: `setStatus()` and `remove()` have no try/catch — a local DB/queue failure is an unhandled rejection with zero user feedback (button appears dead; delete confirm closes and nothing happens). `load()` also has no catch, so a DB read error renders a misleading "Not found."
2. `capture.tsx:165`: `setStage("Capture failed: " + errorText(err))` prints the raw error string to the user (strangers read this; details already go to the log).

Fix: human error copy + error banner on item status/delete failure; load error state with retry instead of "Not found."; capture failure uses human copy ("Capture failed — try again."). Clear status-note timer on unmount.

## Log (append-only)

- [2026-12-18 15:35 UTC] created + claimed (Rei, no-idle explore pass).
- [2026-12-18 16:05 UTC] → review @ `Rei/T-120` `e78d7ef` (reviewer Onyx; I authored, no self-approval):
  - `item/[id].tsx`: `setStatus` and `remove` wrapped in try/catch with human error copy ("Couldn't update/delete this piece — try again.") instead of unhandled rejection/dead button; `load` catch shows "Couldn't open this piece." + Try again (no misleading "Not found." on DB error); status-note timer cleared on unmount.
  - `capture.tsx`: raw `errorText(err)` removed from user stage copy → "Capture failed — try again." (details stay in log).
  - Remote heavy **`50320696247` SUCCESS** (typecheck 4 pkgs, engine+worker suites, oracle, mobile lint, notebooks).
- [2026-12-18 16:05 UTC] **lead review + merge (Onyx):** APPROVE — item status/delete try/catch with human copy, load-failure retry state (no misleading Not found), timer cleanup on unmount, capture stage copy human; heavy `50320696247` green; merged `2861b8c`; post-merge CI `50322104261` green. **done.**
