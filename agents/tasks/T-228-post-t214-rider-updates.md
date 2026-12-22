---
id: T-228
title: Post-T-214/T-162 rider updates — trim t166 to 4 steps; t209/t214 tap Erase + drag center (mask-path safe)
status: done
owner: Coco
priority: high
depends_on: [T-166, T-209, T-214, T-227]
files:
  - tests/t166-tag-editor.yaml
  - tests/t209-cutout-adjust.yaml
  - tests/t214-cutout-textured.yaml
  - agents/tasks/T-228-post-t214-rider-updates.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/t166f, Coco/t209f, Coco/t214f
updated_at: 2026-12-22T15:50Z
---

## Finding

With T-214's street-trained u2netp, the Test Lab virtual camera now yields a valid mask (not fallback), and new-model capture/tagging is slower:
- t166 full 5-step rider failed ~14m on clean/post-T-222 APKs; trimmed 4-step version PASS on clean APK `51060443535` (`51096709144`).
- t209/t214 failed because riders assumed the old fallback/Add default: on a valid mask, Add over a kept area is a no-op (Undo doesn't highlight) and fallback-note assertions don't apply. Updated riders tap **Erase** and drag across the center (always changes kept cells), then Add on a corner; t214 drops conditional fallback-hint assertions.

## Fix / verification

PRs from branches `Coco/t166f` (4-step t166), `Coco/t209f` (Erase-first t209), `Coco/t214f` (Erase-first t214). t166f PASS `51096709144` on clean APK; t165 trimmed PR #99 merged. Rerun t165/t166/t209/t214/t210 on post-T-222 APK `51070361827`.
- [2026-12-22 15:55 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #100 (t166 4-step trim), PR #101 (t209 Erase-first + Add corner stroke), PR #102 (t214 Erase-first, drop conditional fallback assertions) merged; all test-only, checks PASS, branches cleaned. **done.**
