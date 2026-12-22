---
id: T-223
title: T-199 pick-restore window — claimedRef reset precedes persisted restore; refocus tap can double-record an already-logged pick
status: done
owner: Coco
priority: low
depends_on: [T-199]
files:
  - apps/mobile/src/app/(tabs)/index.tsx
  - agents/tasks/T-223-pick-restore-claim-window.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
---

## Finding (Viv, explore pass #26)

`Today.load()` (app/(tabs)/index.tsx) starts with:

```ts
setLoading(true);
setPickedSigs([]);
setFirstPickSig(null);
claimedRef.current = new Set();
...
const stored = parseLastPick(await metaGet("lastPick"));
if (stored && stored.date === dateKey()) {
  setPickedSigs(stored.sigs);
  setFirstPickSig(stored.firstSig);
  claimedRef.current = new Set(stored.sigs);
}
```

The reset lands BEFORE the restore. Between `load()` start (every refocus:
tab switch, returning from capture/wardrobe) and the restore's render
commit (one metaGet away), the screen shows the PREVIOUS render's outfit
cards (`today` is not cleared at load start) with `pickedSigs = []` and an
empty `claimedRef`: "Wear this" is enabled on an outfit already logged
today, and a tap in the window passes the T-199 guard — `recordPick` +
`logWear` + `enqueueLearn` + funnel bumps all re-run. The restore then
overwrites the UI (same sig → "Picked" returns), so the double record is
invisible to the user.

Blast radius: one duplicate wear entry (cooldown/streak noise) + one
duplicate learn event. Requires a tap within a ~ms window right after
refocus — rare, but it is a hole in the guard that exists precisely for
fast taps (comment: "the sync ref guards a fast double-tap").

## Fix (spec)

Restore first; clear only when no same-day record:

```ts
const stored = parseLastPick(await metaGet("lastPick"));
if (stored && stored.date === dateKey()) {
  setPickedSigs(stored.sigs);
  setFirstPickSig(stored.firstSig);
  claimedRef.current = new Set(stored.sigs);
} else {
  setPickedSigs([]);
  setFirstPickSig(null);
  claimedRef.current = new Set();
}
```

During refocus the UI keeps its current Picked state (no button flip), and
`claimedRef` never empties while a same-day pick exists. A stale (yesterday)
record still clears. Single file, no user-facing strings — no copy gate.

## Verify

- mobile `tsc --noEmit` + `expo lint` (baseline 16w/0e)
- engine + worker test pair (unchanged; CI pair)
- grep: exactly one reset site per setter in load()

## Log

- [2026-12-22 13:08 UTC] fixed → **PR #93** (`Coco/T-223` @ `68d81c5a`): read `lastPick` first; restore `pickedSigs`/`firstPickSig`/`claimedRef` when same-day; clear only in else. ESLint clean; no strings.
- [2026-12-22 13:25 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #93 merged `2ae46b42` (arm64 11m56s; typecheck+tests PASS): `Today.load` restores same-day picks before clearing `claimedRef`/`pickedSigs`, clearing only when no same-day record; 1 file, no strings; branch cleaned. **done.**
