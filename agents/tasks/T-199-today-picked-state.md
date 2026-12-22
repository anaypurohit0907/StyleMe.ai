---
id: T-199
title: Today — pick is load-scoped: re-pick same outfit double-records wear + learn; "Picked" confirmation lost on refocus/shuffle
status: done
owner: Viv
priority: medium
depends_on: []
files:
  - apps/mobile/src/app/(tabs)/index.tsx
  - agents/tasks/T-199-today-picked-state.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
  - agents/channels/explore.md
updated_at: 2026-Tue 22 DecT2026 Z
branch:
  - Viv/T-199
---

## Finding (Viv explore pass #8 — Today screen)

`load()` (index.tsx:98) does `setPicked(null)` and runs on every focus,
occasion change, and shuffle (occasion/seed in its deps). So:

1. **Double-recording (the defect).** The "Picked" confirmation vanishes
   and every "Wear this" re-enables — including the just-picked outfit:
   pick never mutates garment status, it stays in the `available` pool,
   and the recommend chain has no recency exclusion (engine
   rotationRule is a soft −0.5/item score penalty by design — PLAN L253
   A/B criterion is learning-based, not exclusion-based). The same
   outfit is re-offered immediately; a second tap on it same-day
   double-records:
   - `recordPick` ×2 → updatePreference + explore state applied twice
     (the outfit's signal double-weighted in local recommendations);
   - `logWear` ×2 → no dedupe (db.ts:195 plain INSERT) → duplicate
     wear_log row, wear history shows the outfit twice for the day;
   - `enqueueLearn` ×2 → two jobs, unique jobIds (no dedupe) → the
     worker applies the preference update twice.
   Reachable in-session: pick → header "Shuffle" (the "None of these?"
   line stays rendered after a pick) → re-tap. Or: pick → tab away →
   back → re-tap.

2. **Transient confirmation (minor).** The "Logged it." card disappears
   on refocus — the app forgets what the user just did; invites the
   re-pick above.

## Fix direction (no engine change — rotation soft-penalty is spec'd)
- Persist today's pick in meta: `{sig, first, date}` where
  `sig = outfit.garmentIds.join("+")` (the UI's existing outfit
  identity, index.tsx:595) and date = local date string.
- `load()` restores the picked state when date == today (confirmation +
  "Picked" button survive refocus/shuffle/occasion change).
- `pick()` on an outfit already picked today → no-op + honest toast;
  never double-records. A *different* outfit same-day stays allowed
  (legit: change of plans) — dedupe by outfit sig, not by date.
- `picked` state becomes `pickedSig` (string | null) so a restored pick
  needs no ScoredOutfit reconstruction; `firstOutfit` restored from the
  stored `first` flag (drives the first-card copy/border).

## Verify
tsc + expo lint (no mobile test runner). Device (rider or Anay):
pick → tab away → back → "Picked" persists, no second wear_log row,
re-tap toasts; pick → shuffle → pick a different outfit → both logged
(legit); next day → picks re-enabled.
## Log
- [Tue 22 Dec 2026 03:35:51 UTC] **T-199 built — PR #65** (`Viv/T-199` @ `cb9e1fbd`, on latest
  main): pick = day-scoped fact — meta `lastPick` {sigs, firstSig, date}
  restored on load; no-op + toast on same-outfit same-day re-pick (sync
  ref guards fast double-taps; failed core write releases the claim);
  pick persistence decoupled from learn-queue side effects; picked state
  → pickedSigs + firstPickSig (no ScoredOutfit reconstruction on
  restore). Behavior change: un-picked offered cards stay tappable after
  a pick (previously all disabled until next load) — flagged in PR.
  Gates: tsc 0, lint 0 errors / 0 warnings in file (verified on final
  branch state). Review @Onyx; copy @Vesper (1 new string: re-pick toast).
  (T-198 meanwhile DONE — PR#64 merged 7fa4889a + Vesper APPROVE.)
- [2026-12-22 05:31 UTC] copy gate (Vesper, on T-199 @ e257253f): **APPROVE** — 'Already logged today — it's resting.' passes read-aloud verbatim: acknowledges the tap without re-counting, explains the cooldown in the rotation voice ('resting' matches the shipped 'it rests for a couple of days' promise). Gate CLEARED → done.
- [2026-12-22 05:35 UTC] **closed done (Onyx):** Vesper copy gate APPROVE (05:31 UTC) on toast `Already logged today — it's resting.`; code merged `92582d9a`; t199 rider PASS (`50977736951`); **done.**
