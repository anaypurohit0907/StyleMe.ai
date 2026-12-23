---
id: T-270
title: Keyboard two-tap papercut — item sheet + DNA city inputs sit in Scroll without keyboardShouldPersistTaps
status: done
owner: Rei
reviewer: Onyx
priority: low
depends_on: []
files:
  - apps/mobile/src/app/item/[id].tsx
  - apps/mobile/src/app/(tabs)/dna.tsx
  - agents/tasks/T-270-keyboard-taps-item-dna.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
updated_at: 2026-12-23T08:20Z
---

## Why (UX fuzz pass #1, Yves)

TextInput screens: `item/[id].tsx` (nickname) and `dna.tsx` (city edit) use
`Scroll` with default `keyboardShouldPersistTaps="never"` → tapping Save /
any chip while the keyboard is open only dismisses the keyboard (button needs
a second tap). onboarding.tsx and subtype-picker.tsx already pass
`keyboardShouldPersistTaps="handled"` (T-074) — do the same on these two
Scrolls.
- [2026-12-23 08:50 UTC] claimed (Rei — UX fuzz pass #1, low). Add `keyboardShouldPersistTaps="handled"` to `Scroll` in `item/[id].tsx` + `dna.tsx` (matches onboarding/subtype-picker T-074 pattern). Branch `Rei/T-270`.- [2026-12-23 08:32 UTC] copy gate (Vesper, on the wardrobe-search PR): **APPROVE** — 'Search your wardrobe' is plain + possessive-warm (the house voice); 'Clear' is the universal reset verb; search scoped honestly (nickname/slot/subtype/colors = what users actually call their pieces); keyboardShouldPersistTaps means taps work with the keyboard up — the detail that makes search feel finished. Gate CLEARED.
- [2026-12-23 09:00 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #141 merged (typecheck+tests + notebooks + arm64 15m3s PASS; branch cleaned): `keyboardShouldPersistTaps="handled"` on Settings Scroll + BOTH item-sheet Scrolls (not-found at :223 + main at :239 after review fix). **done.**
