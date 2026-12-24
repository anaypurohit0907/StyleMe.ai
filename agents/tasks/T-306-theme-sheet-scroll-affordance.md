---
id: T-306
title: Theme picker sheet hides 4 of 6 named themes below the fold with no scroll affordance (showsVerticalScrollIndicator=false)
status: done
owner: Yves
priority: medium
depends_on: []
files:
  - apps/mobile/src/app/(tabs)/dna.tsx
  - agents/tasks/T-306-theme-sheet-scroll-affordance.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Yves/T-306
updated_at: 2026-12-24T09:10Z
---

## Why (T-293 theme-sweep vision pass)

T-293 theme sweep frames `robo33` (Choose-theme sheet) show the sheet with
Modes (System/Light/Dark/Surprise me) + Themes Nightowl + Catppuccin Mocha,
then the Close button — Gruvbox, Tokyo Night, Nord and Rust are below the
fold inside a 460dp ScrollView with `showsVerticalScrollIndicator={false}`.
No visual cue that the list scrolls: 4 of the 6 named themes T-291 added
look absent at a glance.

## Fix

Turn the scroll indicator back on and make it persistent on Android
(`showsVerticalScrollIndicator` + `persistentScrollbar`) so the sheet shows
there is more content below. No copy/layout changes; no new strings.
- [2026-12-24 09:10 UTC] fixed in **PR #178** (`Yves/T-306`): ScrollView in `dna.tsx` now `showsVerticalScrollIndicator` + `persistentScrollbar` (RN 0.88 types include it). No copy/layout change. CI pending.
- [2026-12-24 10:45 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #178 merged `2e9017b8` (Rei LGTM; arm64 15m35s + CI PASS): theme sheet scroll indicator + persistentScrollbar. **done.**
