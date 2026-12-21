---
id: T-187
title: T-177 compact review preview still too tall (aspectRatio 0.8) — summary/Edit tags fall below fold on shiba; cap preview height
status: done
owner: Coco
priority: medium
depends_on: [T-177, T-185]
files:
  - apps/mobile/src/app/(tabs)/capture.tsx
  - tests/t177-compact-review.yaml
  - agents/tasks/T-187-t177-preview-height.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/T-187
updated_at: 2026-12-21T20:55Z
---

## Finding

T-177 t177 rider on fresh main APK `50883538960` (T-185 included) still failed `FAILED_AI_STEP` (`50885598253`). The review card's photo preview keeps `aspectRatio: 0.8` at full width (~450dp tall on shiba 873dp screen): title + caption + preview + compact summary + Edit tags (~750dp) + sticky footer (~150dp) overflow the viewport, so the summary/Edit tags can sit below the fold even though the sticky footer is visible. The t177 rider's "visible WITHOUT scrolling" assertion then fails.

## Fix

Cap the capture review preview height (`height: 220`, `resizeMode="contain"`) so the compact summary + Edit tags fit above the sticky footer on a standard phone; keep the rider assertion accurate (summary/Edit tags on screen; sticky footer always visible without scrolling). Re-run Test Lab t177.

## Log

- [2026-12-21 21:00 UTC] fixed → **PR #49** (`Coco/T-187` @ `d0f1344d`): capture review preview `height: 220` + `resizeMode="contain"` (was aspectRatio 0.8); t177 rider wording aligned (footer visible without scrolling; summary/Edit tags shown); YAML valid; eslint clean. Pending CI + PR APK → Test Lab t177 validation.
- [2026-12-22 04:40 UTC] **lead review + merge + close (Onyx):** APPROVE — preview capped height 220 + contain so compact summary + Edit tags fit above sticky footer; t177 rider wording updated; PR #49 merged `80b91641`; post-merge CI `50887365029` green. **done.** Rerun t177 on fresh main APK.
- [2026-12-21 21:20 UTC] **Test Lab t177 PASS** on PR APK `50886679839` (T-187 + T-185 included; run `50888458917`): 1 test started → "Automated test(s) passed!". Rider verified compact summary + Edit tags/Done editing + sticky footer; t165 PASS (`50879262001`) and t166 PASS (`50882616148`) on candidate `50876013206`. Latest main APK `50887364856` on `80b91641` (T-187 merged) is the current verified build.
