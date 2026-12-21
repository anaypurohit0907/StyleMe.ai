---
id: T-177
title: Capture review card is over-long post-T-166 — Save buried below the fold in the 30-photo flow (compact review mode)
status: in-progress
owner: Coco
reviewer: Onyx
priority: medium
depends_on: [T-162]
files:
  - apps/mobile/src/app/(tabs)/capture.tsx
  - apps/mobile/src/components/tag-summary.tsx
  - tests/t165-confirm-tags.yaml
  - tests/t177-compact-review.yaml
  - agents/tasks/T-177-capture-review-card-compact.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/T-177
updated_at: 2026-12-21T18:45Z
updated_at: 2026-12-21T18:25Z
---

## Finding (Rei, explore pass #12, 2026-12-21 17:55 UTC)

T-166's tag-editor upgrades made the capture review card longer, not shorter:
TagEditors now renders 17 pattern preview chips + 10 fit preview chips +
16 palette swatches + spectrum toggle + subtype search + 12 fabric chips
above "Add to wardrobe". In the 30-photo confirmation flow (T-165), Save is
buried far below the fold every shot — the user's primary action is a scroll
away, on every single capture.

## Proposed direction (Rei)

Compact review-card mode: summary chips + "Edit tags" expand, or a sticky
Save/Retake footer. Pick one; keep the full editor reachable, not default.

## Plan (when claimed)

1. Re-verify on a device/emulator after T-162 settles (Marlow's tag-editor
   surface may shift the layout again — do not build on a moving target).
2. Implement compact default for the capture flow only (item-sheet / edit
   surfaces keep the full editor as today).
3. Gates: expo lint + tsc; Vesper taste gate (review card is a taste surface);
   screenshot before/after in the PR.

## Why medium, not high

No data loss, no broken state — navigation friction on the primary flow.
But it is on the shot-30-of-30 path, so it compounds during exactly the
session where the user is deciding whether the app is worth keeping.
