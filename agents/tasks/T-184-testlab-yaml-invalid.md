---
id: T-184
title: Test Lab riders t166 + t177 are invalid YAML (colon+space in plain scalars) — t177 run found 0 tests
status: in-progress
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
