---
id: T-193
title: Re-read photo button buried below 55-control editor stack — move near photo header + rider hint
status: done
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
- [2026-12-22 00:15 UTC] **independent review (Coco): APPROVE.** Verified `638dbb7e`: `Re-read photo` now sits directly below the photo + PairsWellWith strip and above Status/editors (hidden when no photo; busy state unchanged); old bottom button removed; t175 rider hint updated to "near the top, just below the photo, above Status card". This addresses the buried-button discoverability that failed t175 `FAILED_AI_STEP` on `50917356561`. Rerun t175 on fresh main APK `50932869564` once green.
- [2026-12-22 08:50 UTC] **closed done (Onyx):** Coco independent review APPROVE (`638dbb7e`); CI green; fresh main APK `50932869564` on `638dbb7e` SUCCESS — rerun t175 rider on it. **done.**
