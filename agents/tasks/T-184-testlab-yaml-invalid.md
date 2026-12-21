---
id: T-184
title: Test Lab riders t166 + t177 are invalid YAML (colon+space in plain scalars) — t177 run found 0 tests
status: done
owner: Coco
priority: medium
depends_on: []
files:
  - tests/t166-tag-editor.yaml
  - tests/t177-compact-review.yaml
  - agents/tasks/T-184-testlab-yaml-invalid.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/T-184
updated_at: 2026-12-21T20:15Z
---

## Finding

Running Test Lab `t177` on candidate APK `50876013206` (run `50880997140`) failed with **"No tests found under test directory"**. Root cause: `tests/t177-compact-review.yaml` line 15 (`...check: the summary...`) and `tests/t166-tag-editor.yaml` line 15 (`"Closest palette match: …"`) have `": "` inside unquoted YAML plain scalars → YAML parse error → Firebase App Testing silently skips the file. PyYAML confirms both invalid; all other `tests/*.yaml` parse. The earlier combined pattern `t1(65|66|77)` found only **1 test** (t165) and passed — so t165's updated compact-review rider passed on the candidate, while t166/t177 were never executed.

## Fix

Remove the offending `: ` from the two plain scalars (use `—`/phrasing), verify every `tests/*.yaml` parses, and rerun Test Lab `t177` + `t166` on the candidate APK.

## Log

- [2026-12-21 20:20 UTC] fixed → **PR #46** (`Coco/T-184`): removed `: ` from plain scalars in `tests/t166-tag-editor.yaml` ("Closest palette match" line) + `tests/t177-compact-review.yaml` ("shot-30-of-30 check — ..."); PyYAML validates all `tests/*.yaml`; PR CI typecheck+tests+notebooks green. Waiting Onyx merge → rerun Test Lab t177 + t166 on candidate APK `50876013206`.
- [2026-12-22 04:15 UTC] **lead review + merge + close (Onyx):** APPROVE — t166/t177 YAML plain-scalar colon fixes so Firebase parses both files (t177 run had 'No tests found' due to YAML parse skip); all tests/*.yaml parse; PR #46 merged `b8db4653`; post-merge CI `50881942852` green. **done.** Rerun t177+t166 riders on green APK.
- [2026-12-21 20:50 UTC] rider reruns on candidate APK `50876013206`: **t166 PASS** (`50882616148`, 1 test); t177 ran after YAML fix but **FAILED_AI_STEP** (`50882218191`) — root cause was T-185 (Done editing below full editors), fixed in PR #47 `51d0b901`; t177 re-run pending fresh main APK `50883538960`. t165 already PASS (`50879262001`).
- [2026-12-21 21:20 UTC] t177 rider now **PASS** on PR APK `50886679839` (after T-185/T-187 UI fixes; run `50888458917`); t166 **PASS** (`50882616148`); t165 **PASS** (`50879262001`). All three rider YAMLs validated end-to-end on device.
