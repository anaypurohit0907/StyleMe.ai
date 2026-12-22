---
id: T-210
title: Color picker still basic — "you just have like 10 colors, not enough, make it better"
status: backlog
owner:
priority: high
depends_on: [T-166]
files:
  - apps/mobile/src/components/ui.tsx
branch:
updated_at:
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
