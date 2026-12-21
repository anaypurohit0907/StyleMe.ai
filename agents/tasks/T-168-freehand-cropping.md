---
id: T-168
title: Freehand cropping — user-adjustable cutout boundary (plan for next release)
status: backlog
owner:
priority: medium
depends_on: [T-163]
files: []
branch:
updated_at:
---

## Goal

**Anay's order**: "plan a freehand cropping feature for later" + "the cropping model is not perfect, it needs a lot of work tbh."

## Design (plan only — build after T-163/T-164 ship)

When the cutout model produces a mask that's wrong (too much background, missing parts, fragmented), the user should be able to fix it:

1. **Finger-paint mask**: show the cutout mask as an overlay; user can paint-to-add or erase-to-remove with their finger
2. **Brush size controls**: pinch to zoom the image, adjustable brush radius
3. **Edge snap**: the mask snaps to detected garment edges (from the segmenter's confidence map) as the user paints near boundaries
4. **Before/after toggle**: swipe to see original photo vs cutout
5. **Undo stack**: tap to undo each brush stroke
6. **The corrected mask rides the flywheel** — a user-corrected mask is a training sample for the next segmentation model retrain

## Also feeds T-088 (fashion-specific segmenter)

User-corrected masks from this feature become labeled training data for the on-device segmentation model replacement — closing the "cropping model is not perfect" complaint with data the users themselves generate.

## Acceptance (when built)

- User can correct a cutout in <10 seconds
- Corrected masks export as flywheel training data
- The capture flow (T-164) integrates this as an optional step after tag confirmation
