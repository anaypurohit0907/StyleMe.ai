---
id: T-245
title: t165diag-edit-tags-probe.yaml invalid YAML (unquoted colon in hint/assertion) — fix so full tests/ suite parses
status: done
owner: Coco
priority: low
depends_on: []
files:
  - tests/t165diag-edit-tags-probe.yaml
  - agents/tasks/T-245-t165diag-invalid-yaml.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/T-245
updated_at: 2026-12-22T23:45Z
---

## Finding

`tests/t165diag-edit-tags-probe.yaml` (Marlow's T-165 diagnosis probe) fails PyYAML: unquoted `: ` in hint line 6 (`Report EXACTLY what happens: ...`) and finalScreenAssertion line 9 (`...after tapping Edit tags: either...`). All other tests/*.yaml parse clean; invalid file can break Test Lab `No tests found` on default full-suite runs (T-184 class).

## Fix

Replace colon+space in those two strings with em dash; validate all tests YAML. No app change.

## Log

- [2026-12-22 23:47 UTC] fixed → **PR #122** (`Coco/T-245` @ `e97b7999`): replaced colon+space with em dash in t165diag hint/finalScreenAssertion; all tests/*.yaml parse clean.
- [2026-12-22 23:55 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #122 merged `7d540486` (test-only; checks PASS): t165diag probe YAML colon fix; all tests/*.yaml parse clean; branch cleaned. **done.**
