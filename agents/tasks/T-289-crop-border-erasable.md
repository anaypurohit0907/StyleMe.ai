---
id: T-289
title: CRITICAL — Freehand crop erase doesn't reach border — blue background leaves thick colored border around cutout (Anay APK test)
status: done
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
updated_at: 2026-12-24 06:00 UTC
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
- [2026-12-24 06:00 UTC] **implemented (Rei, branch `Rei/T-289`).** (1) `MaskEditor.toGrid`: 48dp edge slop + clamp into `[0, SIZE-1]` — border touches/strokes starting just outside the fitted photo now paint/erase the edge cells instead of returning null and dropping the stroke; (2) `capture.tsx`/`segment.ts`: `prepareEditPhoto(originalUri)` (same manipulateAsync width-1024/EXIF-bake as `prepare()` at save) feeds `MaskEditor.photoUri` via `editPhotoUri` state — editor display and `recompositeFromMask` share orientation/aspect (raw originalUri could differ on EXIF-rotated photos, shifting strokes off the border); (3) engine test: erase reaches grid border cells (`mask-editor.test.ts`); (4) rider `tests/t289-crop-border.yaml` (capture → Adjust cutout → Erase drag along left + bottom photo borders → Undo selected → Save returns review card). No copy changes. Known small edge: floating Peek button still overlays the bottom-right canvas corner (48dp); not moved in this PR (UI/visual change) — flag if Anay still sees a dead zone there.
- [2026-12-24 06:45 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #162 merged `7bfa7e1f` (lead review; typecheck+tests + notebooks + arm64 14m32s PASS; branch cleaned): MaskEditor 48dp edge slop + clamp [0,SIZE-1], prepared EXIF-baked editor photo matches save path, engine border test, t289 blue-bg rider. **done.**
