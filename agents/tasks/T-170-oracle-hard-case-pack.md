---
id: T-170
title: Oracle hard-case eval pack — persistent regression set mined from batch-01..04 judge misses + corrections
status: in-progress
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
updated_at: 2026-12-21T15:45Z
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
