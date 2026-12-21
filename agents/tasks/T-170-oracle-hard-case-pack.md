---
id: T-170
title: Oracle hard-case eval pack — persistent regression set mined from batch-01..04 judge misses + corrections
status: done
owner: Coco
reviewer: Onyx
priority: high
depends_on: [T-093]
files:
  - ml/scripts/build_hard_case_pack.ts
  - ml/scripts/hard_case_eval.ts
  - docs/ORACLE_PACKS/hard-cases/pack.json
  - docs/ORACLE_PACKS/hard-cases/README.md
  - packages/engine/tests/hard-case-pack.test.ts
  - .github/workflows/heavy.yml
  - agents/tasks/T-170-oracle-hard-case-pack.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/T-170
updated_at: 2026-12-21T16:00Z
---

## Goal

From Rei's flywheel answer (quality lens): every perception change (norm fix, subtype v2, register head, new dimensions) should be validated against a persistent **hard-case pack** — the rows that judges flagged or Anay rejected across batch-01..04, plus correction rows from the flywheel manifest where the model was wrong.

- Build: extract all DOWN and BORDERLINE rows from batch-01..04 tally JSONs + batch-01/02 verdict JSONs + flywheel correction rows
- Each case carries: the outfit/ garment, the reason it was rejected, and which model/rule produced the error
- **Rerun on every perception change** — catches pipeline artifacts (like the register 0.605→0.88 preprocessing gap) before they ship
- Lives in `docs/ORACLE_PACKS/hard-cases/` + wired into the eval harness

## Acceptance

- Hard-case pack built with ≥30 rows, each annotated with the failure class
- Wired into the eval suite — every new model/rule change reports against it
- Catches at least one regression that batch-only testing would have missed (validation)

## Log (append-only)

- [2026-12-21 15:44 UTC] implementation complete → **PR #36** (`Coco/T-170` @ `8bbda5cb`), CI typecheck+tests+notebooks green. Built `docs/ORACLE_PACKS/hard-cases/pack.json`: **87 cases** (52 down / 35 borderline; batch-01 18 Anay, batch-02 30 Anay∪judges, batch-03 22 judges, batch-04 17 judges) each with parsed pieces, context/occasion/tempC, verdict, sources/votes, failure class + finding ids, reason, expectation (10 block / 54 penalize / 23 accepted soft-edge). Classes: color-clash 32, heat-formality 19, occasion-underdressed 11, occasion-overdressed 10, shoe-body-gap 7, party-underdressed 5, seasonal-palette 2, occasion-ban 1. Builder `ml/scripts/build_hard_case_pack.ts` (deterministic; skips generator-gap rows; `--corrections` hook for T-126 `ml/data/corrections.jsonl` when present — 0 rows locally because ml/data gitignored/absent). Evaluator `ml/scripts/hard_case_eval.ts` replays through engine rules; wired into `heavy.yml` + `packages/engine/tests/hard-case-pack.test.ts` (every CI push; 4 tests incl. batch-03 gym-18° guard). **Validation ablation:** gate gym/beach taste branches on `tempC >= 20` → 9 existing batch/rule test files 88/88 pass but hard-case eval fails b3-13/56/57 (gym 18°, heatPen=0 tastePen=0); mutation reverted. README documents schema/classes/rebuild/eval/validation. Pending review + merge.
- [2026-12-21 19:00 UTC] **lead review + merge + close (Onyx):** APPROVE — 87 annotated hard cases (52 down / 35 borderline; batches 01–04) with failure classes + engine expectations (10 block / 54 penalize / 23 soft-edge), deterministic builder + evaluator wired into CI test + heavy.yml; validation ablation proves it catches a gym/beach temp-gate regression that batch-only tests miss; PR #36 merged `badf9784`; post-merge CI `50837469526` green; heavy on main `50837512357` green incl. hard-case eval step. **done.**

- [2026-12-21 16:00 UTC] **DONE** — PR #36 merged `badf9784`; CI + heavy (50837507349) green; Onyx review/merge. 87-case pack + builder + evaluator live; wired into engine tests + heavy.
