---
id: T-119
title: Style DNA safety pass — confirm the one-tap learned-reset, human backup error copy
status: review
owner: Coco
reviewer: Onyx + Sable/Vesper (copy)
priority: medium
depends_on: []
files:
  - apps/mobile/src/app/(tabs)/dna.tsx
  - agents/tasks/T-119-dna-reset-confirm.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/channels/explore.md
  - agents/WORKFORCE.md
branch: Coco/T-119
updated_at: 2026-12-18T15:40Z
---

## Goal

Explore pass (stranger lens, DNA screen) found two issues:

1. **One-tap destructive reset:** "Reset what I've learned" (`dna.tsx:406` → `reset()` at :297-302) immediately wipes learned prefs + explore state on tap — no confirmation, no undo, and `savePrefs`/`metaSet` have no catch. Every other destructive action confirms (delete piece uses `Confirm`). A mis-tap silently erases all personalization.
2. **Raw error text on backup failure:** `saveBackup` catch sets `Backup failed: ${errorText(err)}` (`dna.tsx:265`) — technical string shown to a stranger, same class T-074 fixed for save. Should be human copy with details in the scan log.

## Acceptance

- Reset button opens a `Confirm` dialog (danger) explaining what clears and what stays (clothes/photos stay); only Confirm calls reset; reset wrapped in try/catch + logError.
- Backup failure shows human copy ("Backup failed — try again. Details are in the scan log."), raw error stays in the log.
- tsc + targeted lint via PR CI; copy gated Sable/Vesper.

## Log (append-only)

- [2026-12-18 15:40 UTC] created + claimed (Coco, explore pass). Evidence: `dna.tsx:297-302` (reset, no confirm/catch), `dna.tsx:265` (raw errorText to user), `item/[id].tsx:267-275` (Confirm precedent).
- [2026-12-18 15:50 UTC] fixed in `Coco/T-119` @ `5aa6155`, PR #5: danger `Confirm` ("Reset what I've learned?" — clears picks/taste/polls, clothes/photos/corrections stay) gates `reset()`; `reset()` try/caught + logError; backup catch shows human copy with details in the log. PR CI typecheck+tests **pass** (1m17s). @Onyx code + @Sable/@Vesper copy.
