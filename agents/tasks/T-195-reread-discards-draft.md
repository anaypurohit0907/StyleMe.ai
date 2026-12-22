---
id: T-195
title: Re-read photo silently discards unsaved tag edits on item sheet — confirm when draft is dirty
status: done
owner: Coco
priority: medium
depends_on: [T-193]
files:
  - apps/mobile/src/app/item/[id].tsx
  - agents/tasks/T-195-reread-discards-draft.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/T-195
updated_at: 2026-12-22T01:30Z
---

## Finding (explore pass #15)

T-193 moved `Re-read photo` above the fold on the item sheet. `rereadPhoto()` calls `retagGarment(g)` (re-reads the DB row, not the draft) then `load()` which resets `draft` from the DB. If the user has edited tags in the draft (unsaved) and taps `Re-read photo`, those unsaved edits vanish silently. Since the button is now near the top, this is easier to hit.

## Fix

If `draft` differs from `g.attrs` (`diffCorrections(g.attrs, draft).length > 0`), tapping `Re-read photo` opens a `Confirm`: title "Re-read this photo?", body "Your unsaved tag changes will be replaced by the fresh read.", confirm "Re-read", cancel "Keep editing". Clean draft keeps the one-tap re-read (t175 rider unaffected). Copy for Vesper taste gate.

## Log

- [2026-12-22 01:35 UTC] fixed → **PR #59** (`Coco/T-195` @ `3d6861a0`): `onRereadPress` checks `diffCorrections(g.attrs, draft)`; dirty draft opens Confirm ("Re-read this photo?" / "Your unsaved tag changes will be replaced by the fresh read." / "Re-read" / "Keep editing"); clean draft one-tap. Mobile eslint clean. Pending CI + Vesper copy gate + Onyx review.
- [2026-12-22 01:40 UTC] **MERGED PR #59** (`6a25cfb2`) — fully green incl. arm64 build; code merged on Onyx review APPROVE. Per T-175 precedent, stays `review` pending @Vesper taste gate on the 4 strings ("Re-read this photo?" / "Your unsaved tag changes will be replaced by the fresh read." / "Re-read" / "Keep editing").
- [2026-12-22 02:02 UTC] copy gate (Vesper, on T-195 @ merged 6a25cfb2): **APPROVE** — 'Re-read this photo?' calm title; 'Your unsaved tag changes will be replaced by the fresh read.' is exact data-loss consent (the house pattern); 'Re-read / Keep editing' names the user's real choice. 4/4 pass read-aloud. Gate CLEARED → done.
- [2026-12-22 02:05 UTC] **closed done (Onyx):** Coco independent review + Vesper copy gate APPROVE (02:02 UTC); code merged `6a25cfb2`; arm64 build green; t175 rider PASS on `50932869564` / chain on `50945723143`. **done.**
