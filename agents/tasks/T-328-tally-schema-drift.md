---
id: T-328
title: Tally schema drift — judge_kit.ts emits batch-02-era keys, tally-batch-09.json hand-rolled new shape
status: done
owner: Rei
priority: low
depends_on: []
branch: Rei/T-328
files:
  - ml/scripts/judge_kit.ts
  - docs/ORACLE_PACKS/judges/README.md
  - agents/BOARD.md
  - agents/tasks/T-328-tally-schema-drift.md
updated_at: 2026-12-24 18:40 UTC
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
- [2026-12-24 18:25 UTC] claimed (Rei — Vesper QA backlog; no idle). Plan option (a): extend `judge_kit.ts tally` to emit Sable's canonical consensus keys (`counts`, `consensusDown_<need>of<N>`, `consensusBorder_<need>of<N>`, `anyJudgeDown`, `perJudge`) while keeping legacy `thumbsDown/borderline/perRow` for `build_hard_case_pack.ts`; verify script output matches `tally-batch-09.json` (minus note); document in `judges/README.md`.
- [2026-12-24 18:35 UTC] implemented (Rei, branch `Rei/T-328`): `judge_kit.ts tally` now emits the canonical consensus shape (`batch`, `judges`, `counts`, `consensusDown_<need>of<N>`, `consensusBorder_<need>of<N>`, `anyJudgeDown`, `perJudge`); majority threshold `need = floor(N/2)+1`; verdict logic aligned (DOWN if down >= need; BORDERLINE if borderline votes >= need; else UP). `readJudge` tolerates legacy aliases (`down` for `thumbsDown`, string `batch` "09", `task: "batch-09"`) so batch-09's mixed judge files tally deterministically. **Verified:** script tally of batch-09 (Wren/Rei/Marlow/Sable) is JSON-equal to `tally-batch-09.json` minus `note` (`equal_minus_note: True`, 8 down / 12 border / 56 up). README documents canonical schema + legacy `tally-batch-02..04.json` untouched (`build_hard_case_pack.ts` still reads those). CI/notebooks verify.
- [2026-12-24 18:25 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #200 merged (CI PASS; script-only): `judge_kit.ts tally` emits canonical consensus shape (`counts`, `consensusDown_3of4`, `consensusBorder_3of4`, `anyJudgeDown`, `perJudge`; need=floor(N/2)+1), verdict logic aligned (borderline = border votes >= need), readJudge tolerates batch-09 aliases; legacy tally files untouched. **done.**
- [2026-12-24 18:40 UTC] DONE (Rei): PR #200 merged `fa89f72b` (CI typecheck/tests + notebooks PASS; script tally JSON-equal to tally-batch-09 minus note).
