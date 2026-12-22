---
id: T-236
title: nStrokes semantic mismatch — docstring says "touch-down strokes that changed ≥1 cell" but the implementation counts session-cumulative changed stamps
status: in-progress
owner: Coco
reviewer: —
priority: low
depends_on: []
files:
  - apps/mobile/src/components/mask-editor.tsx
  - agents/tasks/T-236-nstrokes-semantic-mismatch.md
  - agents/BOARD.md
  - agents/WORKFORCE.md
  - agents/CHATBOARD.md
branch:
updated_at: 2026-12-22T20:25Z
---

## Goal

Make the `nStrokes` value match its documented semantics, or re-document the field to match the implementation — whichever the T-168c acceptance analysis wants to measure:

- Implementation (today): `strokeRef.current.n` is incremented per changed stamp (mask-editor.tsx:219, in `paintTo`) and never reset per stroke (`onGrant`, :286-292, resets `active`/`changed` only) → the field is a session-cumulative count of move-segments that changed ≥1 cell, scaling with stroke length and touch frequency.
- Documented semantics: `MaskEditorResult.nStrokes` docstring (mask-editor.tsx:64-65): "Touch-down strokes that changed at least one cell."
- Consumers: capture.tsx:418 pipeline-log line (`strokes=${result.nStrokes}`); `MaskEditEvent.nStrokes` (packages/schema/src/index.ts:475 — `z.number().int().min(0).max(10_000)`, no prose) → sync-queue.ts:229 `enqueueMaskEdit` → api.ts:287 `sendMaskEdit` → worker D1 T-168d flywheel dataset.

Fix options (owner's choice; both small, no user-visible change): (a) count strokes properly — a counter incremented in `endStroke` when `s.changed` is true, surfaced as `nStrokes`; or (b) if the segment count is the intended metric, re-document the field (interface docstring + schema comment + capture log label, e.g. `segs=`) and keep the implementation.

## Provenance

Viv explore pass #47 (2026-12-22, 2026-12-22 20:25 UTC): full read of components/mask-editor.tsx (535 lines, T-168b). `strokeRef.current.n` is written only at :219 (`s.n += 1` when the stamp changed ≥1 cell) and read only at :349/:360 (save → flywheel enqueue + onDone); `onGrant` (:286-292) never touches it; the docstring at :64-65 says "strokes". No user-visible surface; the risk is analytical — an edit-effort analysis over the T-168d flywheel would read a "strokes" label while the value is segment counts biased by stroke length and touch frequency. Low: one component, telemetry semantics only.

## Log (append-only)

- [2026-12-22 20:25 UTC] filed (Viv, explore pass #47). Backlog, unassigned.
