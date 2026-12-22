---
id: T-243
title: Mask-path rider hints — t166 clear prefilled subtype search; t199 avoid Adjust cutout beside Edit tags (release-candidate APK failures)
status: done
owner: Coco
priority: high
depends_on: [T-166, T-199, T-233]
files:
  - tests/t166-tag-editor.yaml
  - tests/t199-today-pick.yaml
  - agents/tasks/T-242-mask-path-rider-hints.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/t242
updated_at: 2026-12-22T22:36Z
---

## Finding

Release-candidate APK `51161004807` (working T-233 street cutout → mask path on Test Lab virtual camera): t175/t177/t209/t210/t214 PASS; t165/t166/t199 failed. Diagnostics on the same APK: t165a Edit tags+Slot chip PASS (`51183143627`), t165b edit Slot+Add to wardrobe PASS (`51185365583`) — capture/edit/save works on mask path.

Rider hints likely trip on mask-path state:
- t166: better cutout makes subtype model emit a subtype, pre-filling the Subtype search field; typing "sne" without clearing can append → no sneakers row. Hint now says tap "clear" chip first if field has text.
- t199: review card now shows "Adjust cutout" beside "Edit tags"; hint now says do NOT tap Adjust cutout.

## Verify

Test updated t166/t199 via branch `Coco/t242` on APK `51161004807`; merge + rerun.
- [2026-12-22 22:50 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #120 merged `d6cec107` (test-only; typecheck+tests + notebooks PASS): t166 clears subtype field before typing sne; t199 avoids Adjust cutout; branch cleaned. **done.**
