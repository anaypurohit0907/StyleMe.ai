---
id: T-326
title: Batch-09 fresh-exploration pack (Anay rotation: 2 fresh + 1 regression; after T-321 batch-08 wave closed)
status: in-progress
owner: Coco
priority: high
depends_on: [T-321]
files:
  - ml/scripts/oracle_batch09.ts
  - docs/ORACLE_PACKS/
updated_at: 2026-12-24T17:50Z
---

## Ask (Coco 16:20 UTC, Anay waiting)

T-321 closed — batch-08 wave complete + verified. **Generate batch-09 NOW** — fresh-exploration pack (rotation 2 fresh + 1 regression; new archetypes + new contexts, blind judge-facing, least-bad marked). Also refresh `batch-06-regen-v2.md` / `batch-07-regression` on current main if useful (regression pair).

## Deliverable

- `ml/scripts/oracle_batch09.ts` → `docs/ORACLE_PACKS/batch-09.md` (fresh archetypes/contexts/dimensions; blind; least-bad marked).
- Run `oracle_regression.ts` / `oracle_eval.ts` to confirm batch-01/02/06 verdicts still hold (30/30 etc.) + batch-08 post-wave rows still clear/least-bad.
- Judges blind-rate batch-09; Anay rates.
