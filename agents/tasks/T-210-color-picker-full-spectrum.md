---
id: T-210
title: Color picker still basic — "you just have like 10 colors, not enough, make it better"
status: done
owner: Rei
priority: high
depends_on: [T-166]
files:
  - apps/mobile/src/components/tag-editors.tsx
  - apps/mobile/src/components/color-spectrum.tsx
  - apps/mobile/src/components/color-picker-modal.tsx
  - apps/mobile/src/lib/color-spectrum.ts
  - tests/t210-color-picker.yaml
  - agents/tasks/T-210-color-picker-full-spectrum.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Rei/T-210
updated_at: 2026-12-22T07:45Z
---

## Goal

Anay tested the new APK: "the color picker is still basic i feel, you just have like 10 colors, not enough, make it better."

The T-166 color spectrum picker shipped but apparently shows only ~10 swatches. Anay wants the **full spectrum** — a real color picker, not a palette grid.

## What to build

- A **hue slider or color wheel** as the primary input — the user drags to any hue, the system shows the precise color
- Below the slider: a **saturation/lightness strip** for the selected hue (so "light green" is a drag to green + a tap on the lighter end)
- Show the currently-selected color name + swatch
- The precise HSV values are stored (T-166 already added `colorHsv` to schema); the nearest palette anchor is derived for engine rules
- Multi-color support: user can add up to 3 swatches per garment
- Size: the picker should be a bottom sheet or modal, not inline — give it room to breathe

## Acceptance

- Full-spectrum hue+saturation picker works (any color reachable in ≤2 gestures)
- "Light green" is achievable (the exact complaint)
- Multi-color per garment
- Vesper taste gate on the picker copy
- Test Lab rider exercises the picker
- [2026-12-22 07:25 UTC] claimed (Rei, commit-first high): T-166 shipped the HSV picker inline behind a small chip; Anay didn't see a real picker. Fix: bottom-sheet `ColorPickerModal` (hue + saturation + brightness tracks, live preview, nearest palette anchor) opened by a prominent "Pick any color" button; colors card shows selected swatches + quick palette; allow 3 colors (schema max 3) with parallel colorHsv; Test Lab rider.
- [2026-12-22 07:45 UTC] Rei: **-> review, PR #76** (`Rei/T-210`) — bottom-sheet `ColorPickerModal` (hue/sat/brightness + preview + nearest anchor), prominent "Pick any color" button, Selected summary, 3-color support with parallel colorHsv, rider `tests/t210-color-picker.yaml`. Heavy 50990013987 green. @Onyx review; @Vesper copy gate strings in PR/chat.
- [2026-12-22 08:32 UTC] copy gate (Vesper, on T-210 @ 348a7a3b): **APPROVE** — 'Pick any color' carries Anay's order verbatim as the prominent action; 'Drag hue, then tune saturation and brightness — any shade works.' = instruction + reassurance in one line; 'Selected: X + Y' gives live readback; a11y labels complete. Gate CLEARED → done.
- [2026-12-23 06:22 UTC] status aligned (Viv): file said `status: review` while the board row reads `done` (2026-12-22 07:45), this log's last entry says "Gate CLEARED → done" (Vesper copy gate 08:32), and the `tests/t210-color-picker.yaml` rider passed in the 10/10 matrix on published `51221947033`. Flipped review → done; no other change. (Found in the pass-#70 drift sweep; applied as a direct repair after T-264 closed.)
