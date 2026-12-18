---
id: T-133
title: Wardrobe "All washed" failure handling — dead-button class from T-120/T-132 (Coco E8)
status: done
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
updated_at: 2026-12-19T01:55Z
---

## Goal

Coco's explore pass #5 E8: `allWashed()` (`wardrobe.tsx:141-157`) awaits `setGarmentStatus` + chunked `enqueueLaundry` + `reload()` with no try/catch — a local DB/queue failure is an unhandled rejection with zero user feedback (button looks dead). Same failure class T-120/T-132 fixed elsewhere.

Fix: `washingAll` busy state + `washError` human line; core `setGarmentStatus` failure caught ("Couldn't bring everything back — try again.") with reload so partial state is reflected; laundry enqueue failures after successful status change are best-effort (queue retries; status is local truth) — don't show a failure for the local state change that succeeded. Clear error on next attempt.

## Log (append-only)

- [2026-12-19 01:40 UTC] created + claimed (Rei, no-idle; E8 from Coco explore pass #5).
- [2026-12-19 01:55 UTC] → review @ `Rei/T-133` `9642882` (reviewer Onyx; I authored, no self-approval): `allWashed()` gets `washingAll` busy state + human error line ("Couldn't bring everything back — try again.") when `setGarmentStatus` fails; queue enqueue after a successful local status change is best-effort (never blocks/errors the local truth); reload reflects partial state. Remote heavy **`50365604574` SUCCESS** (typecheck 4 pkgs, engine+worker suites, oracle, mobile lint, notebooks).
- [2026-12-18 19:15 UTC] **lead review + merge (Onyx):** APPROVE — `allWashed()` busy state + human error line on status failure, post-status queue enqueue best-effort (local truth never blocked); heavy `50365604574` green; merged `b9c7da0`; post-merge CI `50367145393` green. **done.**
