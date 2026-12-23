---
id: T-276-wardrobe-qol-nickname-search.md
title: Wardrobe QoL — empty state duplicates links; nicknames never shown; no search for large closets
status: done
owner: Coco
reviewer: Onyx
priority: medium
depends_on: []
files:
  - apps/mobile/src/app/(tabs)/wardrobe.tsx
  - apps/mobile/src/app/item/[id].tsx
  - apps/mobile/src/components/pairs-well-with.tsx
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Coco/T-276
updated_at: 2026-12-23T08:55Z
---

## Why (Coco QoL/UX-fuzz pass, Anay order)

Fresh empty wardrobe renders the top What to add next + Back up your closet — Settings TextLinks AND repeats both inside the Empty action card (visible duplicate stack). nickname can be set in the item sheet (attrs.nickname, max 64) but is never displayed anywhere — wardrobe tiles show only slot/colors, item title shows slot, PairsWellWith labels slot/colors. And a 60+ target / 200-item closet has only slot/status/color chips — no text search (by nickname/slot/subtype/color).

## Goal

Hide the top TextLinks when the wardrobe is empty (keep one set inside Empty). Show nickname when present: wardrobe tile caption, item sheet Title, PairsWellWith accessibility/label. Add a search TextInput above the filter chips (case-insensitive match on nickname/slot/subtype/colors), with clear control and filtered-empty copy; keep filters combinable and existing empty/error/loading states intact.

## Acceptance

- Fresh install shows each empty-state link once.
- Named piece shows its name in wardrobe tile + item title + pairs label; unnamed pieces unchanged.
- Search narrows 200-item wardrobe live (e.g. silk, sneakers, nickname), clear restores; combines with chips; no matches shows Clear filters/search.
- CI + arm64; t210/t214/t248 still pass.

## Log (append-only)

- [2026-12-23 08:55 UTC] filed (Coco, QoL/UX-fuzz pass).
- [2026-12-23 10:00 UTC] fixed → **PR #149** (`Coco/T-276` @ `2fdcf814`): top empty links gated on `shown.length > 0` (no duplicates); nickname shown on wardrobe tile + item title + PairsWellWith (a11y label too); live search over nickname/slot/subtype/colors + Clear + combined with chips + `keyboardShouldPersistTaps="handled"` on Scroll; Clear filters resets query; filtered-empty copy mentions search. Copy 'Search your wardrobe'/'Clear' → Vesper gate. Merge-order note: T-269 #142 (wardrobe FlatList), #143/T-270 (item/[id].tsx). CI running; @Onyx review.
- [2026-12-23 09:40 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #149 merged (Vesper copy gate APPROVE; typecheck+tests + notebooks + arm64 12m43s PASS; branch cleaned): wardrobe search (nickname/slot/subtype/colors) + Clear, nickname shown on tile/item title/pairs, empty-state duplicate links removed, rebased onto T-269 FlatList. **done.**
