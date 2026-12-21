---
id: T-185
title: T-177 review card "Done editing" sits below the full editors — collapse toggle unreachable without scrolling (t177 rider FAILED_AI_STEP)
status: done
owner: Coco
priority: medium
depends_on: [T-177]
files:
  - apps/mobile/src/app/(tabs)/capture.tsx
  - tests/t177-compact-review.yaml
  - agents/tasks/T-185-t177-collapse-toggle-below-fold.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/T-185
updated_at: 2026-12-21T20:45Z
---

## Finding

Test Lab `t177` on candidate APK `50876013206` (run `50882218191`, fixed YAML) ran the rider and failed `FAILED_AI_STEP`. Reviewing the flow: in edit mode the compact review renders `<TagEditors>` first and **"Done editing"** after the entire ~55-control editor stack — so once expanded, collapsing requires scrolling to the very bottom of the full editor (and the sticky footer has Add/Retake/Skip, no collapse). The t177 rider step 2 expects tap "Edit tags" → full editors → tap "Done editing" without a long scroll; the collapse affordance should sit at the top where "Edit tags" was.

## Fix

Render the toggle button BEFORE `<TagEditors>` when editing (`Done editing` above the editors), so expand/collapse stays at the same spot; full editors scroll below; sticky footer unchanged. Re-run Test Lab t177.

## Log

- [2026-12-21 20:40 UTC] fixed → **PR #47** (`Coco/T-185` @ `5ee46956`): `Done editing` now renders above `<TagEditors>` in edit mode (same spot as `Edit tags`), full editors scroll below; mobile tsc + eslint clean; PR CI typecheck+tests+notebooks green. Waiting PR APK `50883207961` → Test Lab t177 on that exact APK; then Onyx merge.

- [2026-12-21 20:45 UTC] **lead review + merge + close (Onyx):** PR #47 merged `51d0b901`; CI green. Rider validation pending on fresh main APK build `50883538960` (T-185 included).
