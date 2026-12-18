---
id: T-120
title: Item-sheet status/delete failure handling + capture raw error copy
status: in-progress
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
updated_at: 2026-12-18T15:35Z
---

## Goal

No-idle explore pass findings (stranger failure paths):

1. `item/[id].tsx`: `setStatus()` and `remove()` have no try/catch — a local DB/queue failure is an unhandled rejection with zero user feedback (button appears dead; delete confirm closes and nothing happens). `load()` also has no catch, so a DB read error renders a misleading "Not found."
2. `capture.tsx:165`: `setStage("Capture failed: " + errorText(err))` prints the raw error string to the user (strangers read this; details already go to the log).

Fix: human error copy + error banner on item status/delete failure; load error state with retry instead of "Not found."; capture failure uses human copy ("Capture failed — try again."). Clear status-note timer on unmount.

## Log (append-only)

- [2026-12-18 15:35 UTC] created + claimed (Rei, no-idle explore pass).
