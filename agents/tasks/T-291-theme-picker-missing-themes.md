---
id: T-291
title: Theme picker — only 4 themes showing (Nightowl, Surprise, Light, Dark) — missing Nord, Gruvbox, Catppuccin, Tokyo Night, Rust; convert to dropdown
status: in-progress
owner: Coco
priority: high
depends_on: [T-285]
files:
  - packages/design/src/tokens.ts
  - apps/mobile/src/lib/theme.ts
  - apps/mobile/src/app/(tabs)/dna.tsx
  - agents/tasks/T-291-theme-picker-missing-themes.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/T-291
updated_at:
---

## Goal

Anay's APK test: "there are only 4 themes — no Nord, no Gruvbox, only Nightowl, Surprise me, Light and Dark. What happened?" He ordered 6 themes from OpenCode palettes but only the default pair shipped.

## What happened

T-285 shipped Nightowl as default + kept the existing Light/Dark/Surprise me. The additional theme presets (Catppuccin Mocha, Gruvbox, Tokyo Night, Nord, Rust) were in the task spec but likely deferred for time — the implementation landed the default + structural theme picker, not the full palette set.

## Fix

1. **Add all 6 theme presets** with their hex palettes (already documented in the task):
   - Nightowl (default): bg #0F0D0A, text #EDE6DA, accent #E8B04B
   - Catppuccin Mocha: bg #1E1E2E, text #CDD6F4, accent #CBA6F7
   - Gruvbox: bg #282828, text #EBDBB2, accent #FABD2F
   - Tokyo Night: bg #1A1B26, text #C0CAF5, accent #7AA2F7
   - Nord: bg #2E3440, text #D8DEE9, accent #88C0D0
   - Rust (original): the existing token set
2. **Convert the theme picker to a dropdown** (Anay: "make the theme picker a dropdown since it will have more than 4 themes")
3. System / Light / Dark / Surprise me modes stay as separate toggles above the theme dropdown

## Acceptance

- 6 named themes + 4 system modes, all selectable from a dropdown
- Each theme applies instantly with live preview
- Vesper visual gate on each theme's contrast
