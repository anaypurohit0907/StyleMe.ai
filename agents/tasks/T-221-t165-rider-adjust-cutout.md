---
id: T-221
title: t165 rider FAILED_AI_STEP twice on APK 51019504777 — clarify Edit tags vs new Adjust cutout button beside it
status: done
owner: Coco
priority: medium
depends_on: [T-165, T-209]
files:
  - tests/t165-confirm-tags.yaml
  - agents/tasks/T-221-t165-rider-adjust-cutout.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/t165-fix
updated_at: 2026-12-22T11:46Z
---

## Finding

Matrix on APK `51019504777`: t165 FAILED_AI_STEP twice (14m each; runs `51029551942`, `51044551883`) while t209/t210/t166/t175/t177/t199 all passed. New since last t165 PASS: T-209 fallback editor makes "Adjust cutout" visible beside "Edit tags" on every capture review card; old rider hints didn't warn against tapping it.

## Fix

Clarify t165 hints: "Edit tags" (not "Adjust cutout") in steps 2/3/6; scroll to Formality in step 6. No app change; YAML valid. Verified **PASS** on same APK `51019504777` (`51047589807`) via branch ref `Coco/t165-fix`.

## Log

- [2026-12-22 11:45 UTC] **Test Lab t165 PASS** on APK `51019504777` (`51047589807`) with clarified rider via branch ref `Coco/t165-fix`; PR #91 open (test-only). Full 7/7 matrix on `51019504777` PASS; apk-latest promoted 11:50Z.
- [2026-12-22 11:55 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #91 merged (test-only): t165 rider clarifies Edit tags vs the new Adjust cutout button (explicit do-not-tap-Adjust-cutout + scroll hints); **t165 PASS `51047589807`** → full 7/7 matrix on APK `51019504777`. **done.**
