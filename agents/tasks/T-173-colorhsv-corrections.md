---
id: T-173
title: Custom colorHsv picks don't ride corrections / don't survive DNA re-scan (T-166 gap)
status: in-progress
owner: Coco
priority: low
depends_on: [T-166]
files:
  - packages/schema/src/index.ts
  - packages/schema/src/corrections.ts
  - packages/engine/tests/corrections.test.ts
  - apps/mobile/src/components/tag-editors.tsx
  - agents/tasks/T-173-colorhsv-corrections.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/T-173
updated_at: 2026-12-21T17:15Z
---

## Finding (explore pass #11)

T-166 added optional `GarmentAttrs.colorHsv` (parallel to `colors`) for the full-spectrum picker, but `CorrectionSchema` / `CORRECTABLE_FIELDS` / `applyCorrections` only know the palette anchor `colors`:

- Picking a custom shade whose nearest anchor is already in `draft.colors` leaves `colors` unchanged and only changes `colorHsv` → `diffCorrections` emits **zero** corrections; the pick doesn't ride the corrections flywheel.
- On DNA re-scan, `applyCorrections(modelAttrs, corrections)` has no `colorHsv` correction to replay; model attrs carry no `colorHsv` → the user's precise custom shade is lost (falls back to the anchor's default HSV).
- A `colors` correction can also leave a stale parallel `colorHsv` array from the previous color list.

## Fix

- Add `"colorHsv"` to `CorrectionSchema` field enum + `CORRECTABLE_FIELDS`.
- Serialize compactly (`h,s,v|h,s,v`, rounded, bounded ≤64 chars) in `fieldValue`; parse + apply in `applyCorrections` (validate bounds 0..360/0..1; clamp count ≤3; align to colors; clear when colors correction leaves no matching HSV).
- Tests: diff on HSV-only change emits `colorHsv`; apply restores exact HSV on re-scan; malformed/out-of-range ignored; colors correction clears stale colorHsv; legacy no-colorHsv behavior unchanged.

## Acceptance

- Custom shade change records a correction and survives DNA re-scan.
- All engine tests green; mobile tsc/lint clean.
