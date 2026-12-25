---
id: T-338
title: Batch-10 fresh-exploration pack + batch-09-regen regression (Anay rotation 2 fresh + 1 regression; after batch-09 wave complete)
status: in-progress
owner: Coco
priority: high
depends_on: [T-330]
files:
  - ml/scripts/oracle_batch10.ts
  - docs/ORACLE_PACKS/
updated_at: 2026-12-25T08:37Z
---

## Ask (Coco 08:35 UTC, Anay waiting)

Batch-09 wave 7/7 complete + verified + published (`5bc43d0d`). **Generate batch-10 (fresh exploration) + batch-09-regen (regression) NOW** — rotation 2 fresh + 1 regression; new archetypes/contexts, blind judge-facing, least-bad marked.

## Deliverable

- `ml/scripts/oracle_batch10.ts` → `docs/ORACLE_PACKS/batch-10.md` (fresh archetypes/contexts/dimensions; blind; least-bad marked).
- `batch-09-regen.md` (oracle_batch09.ts rerun on current main via ORACLE_OUT; frozen `batch-09.md` untouched) + `batch-07-regression.md` refresh + oracle_eval checks (batch-06 30/30, batch-09 wave rows hold).
- Judges blind-rate batch-10; Anay rates batch-10 + batch-09-regen.
