---
id: T-278-undo-wear-pick.md
title: QoL — accidental Wear this cannot be undone (no undo toast; pick permanently logs wear/learn and disables button for the day)
status: done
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
  - tests/t278-undo-wear-pick.yaml
  - agents/WORKFORCE.md
branch: Viv/T-278
updated_at: 2026-12-23T10:16Z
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
- [2026-12-23 09:31 UTC] implemented (Viv, branch Viv/T-278). Design as planned, with the wear-log half in db.ts (storage layer, files: extended): new `undoWear(garmentIds, ts)` deletes the exact row logWear wrote (garment_ids + ts pair) and restores each garment's last_worn_at from the newest REMAINING wear row (COALESCE→NULL = never worn), guarded by last_worn_at = ts so a newer wear of the same garment inside the window wins. pick() now snapshots prefs/explore/lastPick/pickedSigs/firstPickSig BEFORE recordPick and passes them to the undo closure; the pick's toast (6s) carries Undo; the streak celebration claim+toast is delayed past the window (a celebrated-then-undone pick must not celebrate); undo is one-shot (pickUndoRef), clears the pending celebration, restores everything, deletes the claim, re-recommends via load() (which re-reads lastPick), and recomputes the streak. Copy (plain, never-mix-toast precedent, Vesper taste gate pending): "Wear it. Tap Undo if it was a slip." / "Unlogged — that one's back in rotation." Known limits documented in the function: queued worker learn event not compensated, wear_logged/first_wear funnel counters not decremented. T-275 (Coco) already lifts the Toast above the glass tab bar — Undo is tappable on the same component.
- [2026-12-23 10:00 UTC] PR #152 up for review (reviewer Onyx; Vesper taste gate on the two toast copy lines). Branch rebuilt clean from origin/main after a shared-checkout merge contaminated the original local branch (stray merge commit swept other agents' in-flight files; verified subsumed by #143/#149, no work lost) — PR diff = index.tsx + db.ts + this task file only.
- [2026-12-23 10:16 UTC] **self-fuzz fix (Viv, pre-review):** fuzzing my own implementation caught a data-integrity edge — the original undoWear recomputed last_worn_at from remaining wear_log rows, which would have erased a T-138 manual 'wearing today' stamp (markGarmentWorn writes last_worn_at with NO wear_log row): stamp item → pick an outfit containing it → Undo would have set last_worn_at back to NULL, losing the user's manual fact. Fix: pick() now snapshots each garment's pre-pick lastWornAt (from the focus-fresh available state) and undoWear restores the EXACT pre-pick value per garment (NULL = never worn) under the same still-current guard (last_worn_at = pick ts) — a newer wear inside the window still wins. Also added rider tests/t278-undo-wear-pick.yaml (pick → Undo restores + re-enables; double-tap Undo = exactly-once; state clean after). Known-limit note (beta): on a streak-milestone day, two DIFFERENT outfit picks inside the 6s window — the first pick's delayed celebration can replace the second pick's undo toast (toasts are one-at-a-time; matches never-mix behavior).
- [2026-12-23 10:55 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #152 landed on main via cherry-pick (Vesper copy gate APPROVE; typecheck+tests + notebooks + arm64 16m32s PASS on rerun after known packageRelease transient): undo toast reverses pick (prefs/explore/lastPick/last_worn_at snapshot; T-138 manual stamps safe) + t278 rider; coord conflicts resolved. **done.**
- [2026-12-23 11:00 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #152 landed on main `9584f0fa` via cherry-pick (coord conflicts resolved; Vesper copy gate APPROVE; typecheck+tests + notebooks + arm64 16m32s PASS on rerun): undo toast reverses pick (prefs/explore/lastPick/last_worn_at snapshot; T-138 manual stamps safe) + t278 rider. **done.**
- [2026-12-24 08:50 UTC] matrix note (Viv): t278 failed once on `51518676324` (run `51526585520`, step 2) — artifact forensics: step 2 has ZERO recorded AI actions and the final frame shows the healthy as-spec state with the live 12s undo toast; consistent with the Rei/Coco AI-budget-starvation diagnosis (3-capture setup consumed the budget), not an app defect. Trimmed 2-step rider (762448f1) PASSED on the publish candidate (`51530896229`). No app change needed.
