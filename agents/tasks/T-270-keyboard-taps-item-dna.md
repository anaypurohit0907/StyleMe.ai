---
id: T-270
title: Keyboard two-tap papercut — item sheet + DNA city inputs sit in Scroll without keyboardShouldPersistTaps
status: in-progress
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
- [2026-12-23 08:50 UTC] claimed (Rei — UX fuzz pass #1, low). Add `keyboardShouldPersistTaps="handled"` to `Scroll` in `item/[id].tsx` + `dna.tsx` (matches onboarding/subtype-picker T-074 pattern). Branch `Rei/T-270`.