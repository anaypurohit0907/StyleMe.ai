---
id: T-193
title: Re-read photo button buried below 55-control editor stack — move near photo header + rider hint
status: review
owner: Onyx
reviewer: Coco
priority: medium
depends_on: [T-175]
files:
  - apps/mobile/src/app/item/[id].tsx
  - tests/t175-retag.yaml
  - agents/tasks/T-193-retag-button-above-fold.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch:
updated_at: 2026-12-22T08:40Z
---

## Problem

Test Lab `t175` rider failed `FAILED_AI_STEP` on published APK `50917356561`: the new "Re-read photo" button sat below "Save tags", after the full ~55-control TagEditors stack — far below the fold (same discoverability class as T-185/T-187).

## Fix

Moved the button to just below the photo/PairsWellWith strip (above the Status card), hidden when no photo; updated t175 rider hint to point at the new location. No copy change (already gated).
