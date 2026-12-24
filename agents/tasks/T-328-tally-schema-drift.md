---
id: T-328
title: Tally schema drift — judge_kit.ts emits batch-02-era keys, tally-batch-09.json hand-rolled new shape
status: backlog
owner:
priority: low
depends_on: []
branch:
files:
  - ml/scripts/judge_kit.ts
  - docs/ORACLE_PACKS/judges/README.md
  - agents/BOARD.md
  - agents/tasks/T-328-tally-schema-drift.md
updated_at: 2026-12-24T18:13Z
---

## Finding (Vesper QA, 18:12Z)

`tally-batch-04.json` (script output): `thumbsDown/borderline/perRow`.
`tally-batch-09.json` (Sable, hand-rolled): `consensusDown_3of4/
consensusBorder_3of4/anyJudgeDown/counts/perJudge/note`. `judge_kit.ts`
last touched T-093 — still emits the old shape. Math verified consistent
(3of4 threshold matches; 22/39 correctly excluded at 2-of-4), so this is
format drift only, not a data bug.

## Why it matters

Batch-10+ tally will hit ambiguity: documented pipeline command
(`judge_kit.ts tally`, still in judges/README.md) produces a different
file than what main now carries for batch-09.

## Fix options

(a) extend `judge_kit.ts tally` to emit the consensus keys (preferred —
one schema, script-enforced); or (b) document Sable's shape as canonical
in judges/README.md. Either way, one canonical shape for batch-10.
