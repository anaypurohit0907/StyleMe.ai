---
id: T-278-undo-wear-pick.md
title: QoL — accidental Wear this cannot be undone (no undo toast; pick permanently logs wear/learn and disables button for the day)
status: backlog
owner:
reviewer: Onyx
priority: medium
depends_on: []
files:
  - apps/mobile/src/app/(tabs)/index.tsx
  - apps/mobile/src/lib/local.ts
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch:
updated_at: 2026-12-23T08:55Z
---

## Why (Coco QoL/UX-fuzz pass, Anay order)

pick() in Today immediately calls recordPick + logWear + queues learn + persists lastPick and disables the outfit button as Picked. A mis-tap on Wear this has no undo path (the toast system supports Undo for never-mix; pick has none), so the wear count/streak/preferences and rotation cooldown are permanently affected.

## Goal

After a pick, show a short toast with Undo (reuse Toast pattern) that reverses the local write: remove the wear entry just logged, undo the pref/explore update (or snapshot prefs before recordPick and restore), remove the sig from pickedSigs/lastPick, and re-enable the outfit. Keep success haptic/streak logic safe (don't claim streak celebration until toast settles or adjust on undo). Document limits (worker learn event already queued — best effort or add compensating event).

## Acceptance

- Tap Wear this -> Undo toast appears; Undo restores pre-pick prefs/wear/lastPick and re-enables button; double-tap guarded.
- No undo -> behaves as today; streak/milestone only counts settled picks.
- CI + arm64; t199 pick-persistence rider still passes.

## Log (append-only)

- [2026-12-23 08:55 UTC] filed (Coco, QoL/UX-fuzz pass).
