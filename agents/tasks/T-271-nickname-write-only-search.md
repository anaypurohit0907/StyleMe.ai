---
id: T-271
title: Nickname is write-only + no wardrobe search — named pieces never show their name, 200-item closets have no way to find one
status: backlog
owner: —
reviewer: Onyx
priority: medium
depends_on: []
files:
  - apps/mobile/src/app/(tabs)/wardrobe.tsx
  - apps/mobile/src/app/item/[id].tsx
  - agents/tasks/T-271-nickname-write-only-search.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
updated_at: 2026-12-23T08:55Z
---

## Why (QoL sweep pass #2, Yves)

`attrs.nickname` (schema max 64) is editable in `item/[id].tsx` ("Give it a
name — optional") and preserved through retag/backup (retag-merge, T-208-era),
but **nothing displays it**: wardrobe tiles show `slot · colors`, item sheet
Title shows `draft.slot`, Today/why-panel don't read it. A user who names a
piece ("blue interview shirt") never sees that name again.

Compounding: at the 60+ onboarding target and 200-item stress case, wardrobe
only has slot/status/color chips — no text search — so finding a named piece
means scrolling hundreds of tiles.

## Fix (QoL)

1. Wardrobe tile: show `nickname` when set (fallback `slot · colors`).
2. Item sheet Title: nickname when set (slot stays in the subtitle/fields).
3. Wardrobe search: small TextInput filtering `shown` by nickname / slot /
   colors (case-insensitive, clear chip; keyboardShouldPersistTaps="handled").
