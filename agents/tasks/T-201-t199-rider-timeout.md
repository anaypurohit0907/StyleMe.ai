---
id: T-201
title: t199 Today pick rider TIMED_OUT on T-199 APK — split combined capture steps into one-piece-per-step (6 steps)
status: in-progress
owner: Coco
priority: medium
depends_on: [T-199, T-200]
files:
  - tests/t199-today-pick.yaml
  - agents/tasks/T-201-t199-rider-timeout.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/T-201
updated_at: 2026-12-22T04:35Z
---

## Finding

T-200 rider `tests/t199-today-pick.yaml` TIMED_OUT on green T-199 APK `50967062552` (`50971493766`): step 1 combined "capture two pieces" + step 2 "capture third + open Today" — multi-capture hints plus 3 ONNX captures exceeded App Testing AI timeout (no assertion failure; test never finished).

## Fix

Split captures into one piece per explicit step (like t165 which passes): 1) capture/save piece 1, 2) capture/save piece 2, 3) capture/save piece 3 + open Today, 4) tap "Wear this" → confirmation + "Picked", 5) tab away/back → persists, 6) Shuffle → confirmation remains. No app change; rerun on APK `50967062552`.

## Log

- [2026-12-22 04:40 UTC] revised per Onyx (trim ≤4 steps): step 1 captures 3 pieces with explicit cycle hints + opens Today; step 2 Wear this → "Logged it."/"First one's logged." + "Picked"; step 3 tab away/back persists; step 4 Shuffle keeps confirmation. **PR #68** updated (`Coco/T-201`).
