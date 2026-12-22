---
id: T-219
title: t210 Test Lab rider invalid YAML (colon+space in hint) — Firebase finds 0 tests; fix + rerun on APK 51019504777
status: done
owner: Coco
priority: high
depends_on: [T-210]
files:
  - tests/t210-color-picker.yaml
  - agents/tasks/T-219-t210-rider-yaml.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/T-219
updated_at: 2026-12-22T10:10Z
---

## Finding

Rider matrix on APK `51019504777`: t210 run `51029352648` failed in 43s with Firebase `No tests found` — `tests/t210-color-picker.yaml` is invalid YAML (unquoted `Selected: …` / `Closest palette match: …` colons in hint strings; PyYAML scanner error line 7 col 157). Same class as T-184. All other tests/*.yaml parse clean.

## Fix

Replace colon+space phrases in hints with plain wording (no new app copy); validate all tests YAML; rerun t210 on APK `51019504777`.

## Log

- [2026-12-22 10:15 UTC] fix cherry-picked to main `2130674c` by Onyx (PR #87 closed as superseded); all tests/*.yaml parse clean. t210 rerun queued after current matrix chain on APK `51019504777`.
- [2026-12-22 11:14 UTC] **Test Lab t210 PASS** on APK `51019504777` (run `51041834138`) after YAML fix `2130674c` — full-spectrum picker rider validated (5 steps, 6m). T-219 done.
- [2026-12-22 11:25 UTC] **closed done (Onyx):** YAML fix cherry-picked `2130674c`; **t210 rider PASS `51041834138`** on APK `51019504777` (color picker bottom sheet + 3 colors verified). **done.**
