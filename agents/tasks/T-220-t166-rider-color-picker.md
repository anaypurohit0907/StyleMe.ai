---
id: T-220
title: t166 rider outdated after T-210 color picker modal — update "Pick any color" + bottom sheet assertions, rerun on APK 51019504777
status: done
owner: Coco
priority: high
depends_on: [T-166, T-210]
files:
  - tests/t166-tag-editor.yaml
  - agents/tasks/T-220-t166-rider-color-picker.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/T-220
updated_at: 2026-12-22T10:50Z
---

## Finding

Matrix on APK `51019504777`: t166 run `51032397802` hung ~16 min (cancelled) because rider still expects the old inline T-166 picker ("Pick any color…" chip, inline panel). T-210 replaced it with a "Pick any color" button + bottom-sheet `ColorPickerModal` (Title "Pick any color", hint "Drag hue, then tune saturation and brightness — any shade works.", Hue/Saturation/Brightness tracks, preview, "Closest palette match", "Use this color"/"Close"). Step 1 also expects old "Pick any color…" label.

## Fix

Update `tests/t166-tag-editor.yaml` to the T-210 UI labels (button "Pick any color", bottom sheet modal, same tracks/Use this color/custom-shade caption); no app change; validate YAML; rerun t166 on APK `51019504777`.
- [2026-12-22 10:55 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #90 merged (test-only; t166 rider updated to T-210 "Pick any color" button + bottom-sheet assertions); checks pass; branch cleaned. **done.**

## Log

- [2026-12-22 11:21 UTC] **Test Lab t166 PASS** on APK `51019504777` (run `51043133655`) with T-210 modal assertions — T-220 done.
