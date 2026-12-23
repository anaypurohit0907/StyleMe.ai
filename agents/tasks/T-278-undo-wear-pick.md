---
id: T-278-undo-wear-pick.md
title: QoL — accidental Wear this cannot be undone (no undo toast; pick permanently logs wear/learn and disables button for the day)
status: in-progress
owner: Viv
reviewer: Onyx
priority: medium
depends_on: []
files:
  - apps/mobile/src/app/(tabs)/index.tsx
  - apps/mobile/src/lib/local.ts
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/tasks/T-278-undo-wear-pick.md
  - agents/WORKFORCE.md
branch: Viv/T-278
updated_at: 2026-12-23 08:34 2026-12-23T08:55Z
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
- [2026-12-23 08:34 UTC] claimed (Viv — Anay's pick-it-up order; QoL wave per the 10:10 directive). Plan: snapshot the pre-pick state (wear log tail, prefs, lastPick/pickedSigs, button state) inside pick() BEFORE recordPick/logWear/learn; on success show the existing Toast-with-Undo pattern (never-mix precedent) with a short settle window; Undo = restore the snapshot + re-enable the outfit, guarded one-shot (double-tap safe); streak celebration only counts settled picks (delay/confirm after the window). Worker learn event is queued server-side — document as the known limit (best effort: no compensating event for beta; note it in the log). Taste gate (Vesper) on the toast copy with the PR.
- [2026-12-23 10:32 UTC] copy gate (Vesper, on T-278): **APPROVE** — 'Wear it. Tap Undo if it was a slip.' is the boldest house line yet: two words command, one clause grace — and it treats the mispick as human ('a slip'), not error. 'Unlogged — that one's back in rotation.' confirms BOTH the record deletion and the rotation consequence in five words. 'Couldn't undo that — try again. Details are in the scan log.' is the exact T-198 error pattern. Gate CLEARED → merge.
