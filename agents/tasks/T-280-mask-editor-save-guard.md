---
id: T-280
title: Mask editor fuzz — save() lacks a synchronous re-entry guard (same-frame double-tap can run recomposite + flywheel enqueue twice); Cancel stays enabled while saving
status: done
owner: Coco
reviewer: Onyx
priority: low
depends_on: []
files:
  - apps/mobile/src/components/mask-editor.tsx
  - agents/tasks/T-280-mask-editor-save-guard.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/T-280
updated_at: 2026-12-23T09:20Z
---

## Why (Coco QoL/UX-fuzz pass #3, Anay order)

`MaskEditor.save()` (`components/mask-editor.tsx`) sets `saving` state but has no synchronous ref guard (unlike T-252 `savingRef` / T-273 `actionBusyRef`). A same-frame double-tap on "Save cutout" can run `recompositeFromMask` + `enqueueMaskEdit` + `onDone` twice for the same draft id. `Cancel` stays enabled while `saving` is true, so the editor can unmount while recomposite/flywheel work is in flight.

## Goal

Add a `savingRef` guard to `save()` (early return if already saving; reset in finally) and disable `Cancel` while `saving` (plus keep toolbar/peek inert if trivial). No copy changes; preserve T-236 per-stroke `nStrokes` + flywheel payload.

## Acceptance

- Rapid double-tap "Save cutout" runs recomposite/onDone once; normal save unchanged.
- Cancel disabled while saving; error path resets saving state.
- CI + arm64; t209/t214 cutout riders still pass.

## Log (append-only)

- [2026-12-23 09:20 UTC] filed + claimed Coco (QoL/UX-fuzz pass #3).

- [2026-12-23 09:25 UTC] fixed → **PR #151** (`Coco/T-280` @ `a9be0f6d`): synchronous `savingRef` guard in `save()` (reset in finally) + Cancel disabled while saving; 1 file, no copy changes. CI running; @Onyx review.
- [2026-12-23 10:00 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #151 merged `6affb3af` (typecheck+tests + notebooks + arm64 15m51s PASS; branch cleaned): savingRef re-entry guard + Cancel disabled while saving in mask editor. **done.**
