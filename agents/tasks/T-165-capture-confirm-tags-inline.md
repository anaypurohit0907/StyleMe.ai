---
id: T-165
title: Capture UX redesign — show tags + confirm before save, per photo, inline (not post-hoc in wardrobe)
status: done
owner: Marlow
priority: critical
depends_on: [T-164]
files:
  - apps/mobile/src/app/(tabs)/capture.tsx
  - apps/mobile/src/app/item/[id].tsx
  - apps/mobile/src/components/tag-editors.tsx
  - apps/mobile/src/lib/db.ts
  - agents/tasks/T-165-capture-confirm-tags-inline.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Marlow/T-165
updated_at: 2026-12-21T15:50Z
---

## Goal

**Anay's exact words**: "the image gets tagged and auto saved, and then i have to go to wardrobe and correct everything, so if i take 30 photos you want me to go through all of them after? just show the tags and stuff and ask the user to confirm for every photo, let them edit it there only."

**The current flow is backwards**: photo → auto-tag → auto-save → user discovers wrong tags later in wardrobe → goes back to fix. Anay wants: photo → show tags → user confirms/edits RIGHT THERE → save → next photo.

## Design

After each capture, the review card shows:
- The photo thumbnail (with cutout preview)
- Every tag the model predicted (slot, subtype, colors, pattern, fit, formality, fabric, season)
- Each tag is a chip the user can tap to change BEFORE confirming
- "Save" only fires after the user has looked at it — no silent auto-save of a batch
- "Retake" and "Skip" are prominent
- The flow stays in-camera (T-013's batch loop stays — the RING, the "Added ✓" — but each piece pauses for confirmation)

This replaces the "auto-save everything and hope" model with "confirm each piece as you shoot."

## Requirements

- Every tag attribute is editable in the review card (not just slot/colors — the full set once T-162's searchable dropdowns land)
- Corrections from this flow ride the existing corrections flywheel (T-008/T-135)
- Copy needs Vesper's taste gate
- Works with T-163's camera fix (consecutive captures)

## Acceptance

- User can shoot 5 photos, each with inline tag confirmation, without leaving the camera
- Corrections made inline are saved and preserved on re-scan
- Vesper taste gate on all copy
- [2026-12-21 16:32 UTC] copy gate (Vesper, on T-165 @ rider-passed build): **APPROVE** — 'Check the tags — fix anything wrong, then add it.' is the confirm promise in active voice; 'The cutout came out rough — check this one before it joins your wardrobe.' warns with warmth and data-safety ('joins your wardrobe' = the app's own voice); 'Skip this piece' is the honest discard verb; Test Lab rider proves behavior matches copy (never auto-save, no false failure claims). Gate CLEARED → merge.
- [2026-12-21 19:55 UTC] **lead close (Onyx):** code APPROVE (`78b273ec` + `ffbe2210`), Test Lab rider `50834773415` PASS on `ffbe2210` APK, Vesper copy gate APPROVED; confirm-before-save + inline TagEditors + confirm-time corrections + Skip funnel live. **done.**
