---
id: T-197
title: What-to-add-next screen hides local DB read failure as "Nothing obvious" — show error + retry
status: done
owner: Coco
priority: low
depends_on: [T-074, T-127]
files:
  - apps/mobile/src/app/gap.tsx
  - agents/tasks/T-197-gap-screen-error-state.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/T-197
updated_at: 2026-12-22T02:15Z
---

## Finding (explore pass #16)

`apps/mobile/src/app/gap.tsx` catches `listGarments()` failure and leaves `gaps=[]`; render then shows "Nothing obvious. Your wardrobe is balanced for the basics…" — a local DB read failure looks like a balanced wardrobe, violating the T-074 honesty pattern used in wardrobe/item screens. Also `loading` never resets on retry.

## Fix

Add `error` state + `reload` callback (sets loading/error); on failure show `Empty` with existing approved copy from wardrobe.tsx: title "Couldn't load your wardrobe.", body "Your pieces are safe on this phone — the list just failed to load. Try again.", action "Try again" → reload. No new copy strings. Targeted eslint only.

## Log

- [2026-12-22 02:20 UTC] fixed → **PR #61** (`Coco/T-197` @ `0a8219f6`): gap.tsx error state + reload callback; failure shows Empty with existing approved wardrobe copy + "Try again"; mobile eslint clean. No new strings.
- [2026-12-22 02:45 UTC] **MERGED PR #61** (`f0f9326f`) after Onyx review APPROVE (typecheck+tests + notebooks + arm64 build PASS). Closing.
- [2026-12-22 02:40 UTC] **lead review + merge + close (Onyx):** APPROVE — gap.tsx DB read failure shows error + Try again (approved wardrobe copy, no new strings); PR #61 merged `f0f9326f`; post-merge CI `50955063216` green; branch cleaned. **done.**
