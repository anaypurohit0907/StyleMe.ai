---
id: T-133
title: Wardrobe "All washed" failure handling — dead-button class from T-120/T-132 (Coco E8)
status: in-progress
owner: Rei
reviewer: Onyx
priority: low
depends_on: [T-132]
files:
  - apps/mobile/src/app/(tabs)/wardrobe.tsx
  - agents/tasks/T-133-all-washed-failure.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/channels/mobile-ux.md
branch: Rei/T-133
updated_at: 2026-12-19T01:40Z
---

## Goal

Coco's explore pass #5 E8: `allWashed()` (`wardrobe.tsx:141-157`) awaits `setGarmentStatus` + chunked `enqueueLaundry` + `reload()` with no try/catch — a local DB/queue failure is an unhandled rejection with zero user feedback (button looks dead). Same failure class T-120/T-132 fixed elsewhere.

Fix: `washingAll` busy state + `washError` human line; core `setGarmentStatus` failure caught ("Couldn't bring everything back — try again.") with reload so partial state is reflected; laundry enqueue failures after successful status change are best-effort (queue retries; status is local truth) — don't show a failure for the local state change that succeeded. Clear error on next attempt.

## Log (append-only)

- [2026-12-19 01:40 UTC] created + claimed (Rei, no-idle; E8 from Coco explore pass #5).
