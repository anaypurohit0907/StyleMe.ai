---
id: T-209
title: CRITICAL — Cutout adjusting feature broken: only Peek works, brush/paint/erase non-functional
status: in-progress
owner: Coco
priority: critical
depends_on: []
files:
  - apps/mobile/src/app/_layout.tsx
  - apps/mobile/src/components/mask-editor.tsx
  - tests/t209-cutout-adjust.yaml
  - agents/tasks/T-209-cutout-adjust-broken.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - apps/mobile/src/components/mask-editor.tsx
  - agents/tasks/T-209-cutout-adjust-broken.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Rei/T-209
updated_at: 2026-12-22T07:15Z
---

## Goal

Anay tested the new APK: **the cutout adjusting feature (T-168 freehand cropping) is broken — only the "Peek" button works, the actual mask-editing (paint-to-add, erase-to-remove) does not respond to touch.**

He said: "the cutout adjusting feature does not work, only the peek button works" + "it still seems like an unusable piece of shit, but with a few more fixes it might just become usable."

## Debug protocol

- Reproduce on a real device: open the cutout adjust UI, try to paint/erase the mask
- Likely suspects:
  1. Touch events not reaching the mask-editing canvas (gesture handler conflict with ScrollView/gesture system)
  2. The paint overlay may have `pointerEvents="none"` inherited from the flash animation wrapper
  3. Brush radius 0 or the touch-to-canvas coordinate mapping broken
  4. The editMask API (T-168a) may be wired but the touch handler never calls it
- Fix the root cause, verify with a Test Lab rider that paints and erases

## Also: Peek button too small

Anay: "make it a bit bigger so its easier to click" — increase the Peek button tap target to ≥48px hitSlop.

## Acceptance

- User can paint-to-add and erase-to-remove on the cutout mask on a real device
- Peek button is ≥48px
- Test Lab rider exercises the paint/erase path
- [2026-12-22 07:15 UTC] claimed (Rei, commit-first critical): **ROOT CAUSE FOUND — app root has no `GestureHandlerRootView`.** `mask-editor.tsx` is the only GestureDetector user (T-168b); RNGH v3 `useEnsureGestureHandlerRootView()` throws in __DEV__ when root context is missing but is silent in release builds → gestures are simply never recognized in the APK while the Peek `Pressable` still works (exactly Anay's symptom). Fix: wrap RootLayout in `<GestureHandlerRootView style={{ flex: 1 }}>` + enlarge Peek tap target ≥48px + Test Lab rider exercising paint/erase.

## Log

- [2026-12-22 06:35 UTC] **Root cause found + fixed → PR #74** (`Coco/T-209` @ `d8555dc6`): `MaskEditor` uses RNGH `GestureDetector` (`usePanGesture`/`usePinchGesture`) but the app root was never wrapped in `GestureHandlerRootView` — no touches reached the detector (Peek Pressable was the only working control). Fix: wrap root in `GestureHandlerRootView style={{flex:1}}` in `_layout.tsx`; Peek hit target ≥48px (`minWidth/minHeight 48`, centered); new 4-step rider `tests/t209-cutout-adjust.yaml` (open editor → Add stroke → Erase stroke + hold Peek → Save cutout returns review card). ESLint no new issues; CI pending.
