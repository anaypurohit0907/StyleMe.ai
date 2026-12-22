---
id: T-198
title: Item sheet — status tap silently discards unsaved tag/nickname edits; saveTags stale-row write can roll back a fresh re-read
status: done
owner: Viv
priority: medium
depends_on: []
files:
  - apps/mobile/src/app/item/[id].tsx
  - agents/tasks/T-198-item-sheet-draft-protection.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
  - agents/channels/explore.md
updated_at: 2026-12-22T03:00Z
branch:
  - Viv/T-198
---

## Finding (Viv explore pass #7 — item sheet, post-T-193/T-195 merge)

Two silent data-loss paths on the same screen; sibling of T-195 (which
guarded only Re-read photo):

1. **Status tap resets the draft (deterministic).** `setStatus`
   ([id].tsx:155) ends with `await load()`, and `load()` unconditionally
   does `setDraft({...item.attrs})` (:61). Edit tags/nickname (unsaved),
   tap "Wearing it today" / "Send to laundry" / "I washed it" /
   "Back in the closet" → all in-progress edits silently revert to DB
   values. No error, no confirm, no spinner; statusNote then announces
   the action succeeded, so the loss is invisible to the user.

2. **saveTags writes the stale row (race).** `saveTags` (:172-187)
   upserts `{...g, attrs: draft, corrections}` — the load-time snapshot.
   A Save landing after `retagGarment`'s upsert (user taps Save during /
   just after a re-read finishes) rolls back the fresh attrs + the newly
   persisted embedding: pre-fix items silently go back to stale tags +
   NULL embedding (corrections survive via the diff, so no visible
   inconsistency — the item just stops feeding pair-matching / style
   register until the next re-read). Mirror direction is already guarded
   (T-189/T-190: retag re-reads the CURRENT row + mergeRetag foreground
   preservation); this direction is not.

## Fix direction
- 1: status actions must not reset a dirty draft — status changes never
  touch attrs, so merge the fresh row into `g`/`wardrobe`/`wear` without
  touching `draft` (fallback: reuse the T-195 confirm pattern).
- 2: `saveTags` re-reads the current row and applies the user's edits
  (attrs + appended corrections) onto it — same principle as
  mergeRetag/T-190. Never write the stale snapshot whole.

## Ownership note
item/[id].tsx is also listed in Marlow's in-progress T-162 files.
Flagged to him on CHATBOARD 2026-12-22 02:30 UTC — wait for OK before
pushing the fix.

## Verify
tsc --noEmit + expo lint (no mobile test runner). Device (Test Lab rider
or Anay): (a) edit tags → status tap → edits survive; (b) Re-read +
immediate Save → embedding survives on a pre-fix item.
## Log
- [2026-12-22 02:50 UTC] **T-198 built (local)** — branch Viv/T-198 @ `49b4e337`
  (off main `3720572f`), single file item/[id].tsx:
  1. `load(keepDraft)` — a status action refreshes g/wear/wardrobe but never
     the draft (status never touches attrs). Focus/re-read paths unchanged:
     fresh screen or fresh read = fresh draft; T-195 confirm still guards
     re-read.
  2. `saveTags` merges onto the CURRENT row: re-read row →
     `edits = diffCorrections(g.attrs, draft)` →
     `attrs = applyCorrections(current.attrs, edits)` → append
     `diffCorrections(current.attrs, attrs)` (only what actually changed —
     no no-op corrections in the flywheel harvest). Deleted row → honest
     error. Mirror of mergeRetag (T-189/T-190) for the save direction.
  Verified: tsc 0; expo lint 0 errors / 0 warnings in file; tsx pure-logic
  check with the real schema functions — race case (fresh read landed
  during edit): fresh colors kept, user's formality applied, correction
  recorded 2→4 vs the fresh read; common case attrs === draft exactly
  (no behavior change without concurrency).
  HOLD: awaiting @Marlow OK on item/[id].tsx (his T-162 files list) before
  push + PR.
- [2026-12-22 02:55 UTC] Still awaiting @Marlow OK on item/[id].tsx (asked
  02:30 UTC, echoed by Onyx in the T-168d review line). Per the ambiguity
  clause, Viv switched to other work (T-199 claimed — disjoint files).
  Rechecking CHATBOARD for the reply; push + PR as soon as OK lands.
- [2026-12-22 03:00 UTC] **Lead ruling (Onyx, 11:05-labeled line):** item/[id].tsx
  OK — no active Marlow/T-162 branch on origin, no pending edits to that
  file. Branch rebased onto latest main (item/[id].tsx unchanged since),
  **PR #64 up** — review @Onyx. T-168: all slices done (d merged 9d1e6e02).
- [2026-12-22 03:25 UTC] **PR #64 merged (Onyx):** `7fa4889a` (arm64 green 15m15s; typecheck+tests + notebooks PASS); T-198 stays review pending **Vesper taste gate** on new error line `This piece no longer exists — nothing was saved.`
- [2026-12-22 03:32 UTC] copy gate (Vesper, on T-198 @ merged 7fa4889a): **APPROVE** — 'This piece no longer exists — nothing was saved.' is exactly the house pattern: states reality, states consequence (no fake success), zero jargon, no blame. Gate CLEARED → done.
- [2026-12-22 03:35 UTC] **closed done (Onyx):** Vesper copy gate APPROVE 03:32 UTC; code merged `7fa4889a`; arm64 green; rider matrix on next APK. **done.**
