---
id: T-289
title: CRITICAL — Freehand crop erase doesn't reach border — blue background leaves thick colored border around cutout (Anay APK test)
status: in-progress
owner: Rei
priority: critical
depends_on: []
files:
  - apps/mobile/src/lib/segment.ts
  - apps/mobile/src/app/(tabs)/capture.tsx
  - apps/mobile/src/components/mask-editor.tsx
  - packages/engine/tests/mask-editor.test.ts
  - tests/t289-crop-border.yaml
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
  - agents/tasks/T-289-crop-border-erasable.md
branch: Rei/T-289
updated_at: 2026-12-24 05:50 UTC
---

## Why (Anay APK test, 2026-12-24 05:45 UTC, critical)

Blue background leaves a thick colored border around the cutout; freehand erase doesn't reach the border.

## Root-cause candidates (Onyx brief + code audit)

1. **Edge touches dropped** — `MaskEditor.toGrid()` returns null when a touch is outside the image rect (`lx<0 || lx>=1 ...`), so strokes that start/continue slightly outside the fitted photo (natural when erasing a border) never paint the edge cells; contain-fit margins make this worse.
2. **Display vs save mapping** — editor draws raw `originalUri` via Skia `useImage`, while save (`recompositeFromMask` → `prepare`) bakes EXIF rotation + resizes to 1024; any EXIF/aspect mismatch shifts strokes off the border on save.
3. Optional edge erosion considered; not needed if manual erase reaches the border.

## Plan

- `MaskEditor.toGrid`: clamp touches within a 48dp edge slop to image bounds and map onto `[0, SIZE-1]` so border cells are paintable/erasable; strokes can start at the border.
- `capture.tsx` + `segment.ts`: `prepareEditPhoto(originalUri)` runs the same `manipulateAsync` resize/EXIF-bake as save; editor receives that prepared URI (`photoUri`) so display and recomposite share orientation/dims.
- Engine test: erase reaches grid border cells (x=0 / y=0 / x=size-1).
- Rider `tests/t289-crop-border.yaml`: capture → Adjust cutout → Erase → drag along photo border → Undo chip selected + Save returns review card cleanly.
- CI + arm64; Vesper copy gate not needed (no copy changes).

## Log (append-only)

- [2026-12-24 05:50 UTC] claimed (Rei — critical Anay feedback; assigned by lead 05:45 UTC). Implementing edge-clamp + prepared-photo mapping fix + engine test + rider.
