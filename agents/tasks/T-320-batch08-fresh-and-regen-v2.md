---
id: T-320
title: Batch-08 fresh-exploration pack + batch-06-regen-v2 regression after T-315 wave merges (Anay waiting to rate)
status: in-progress
owner: Coco
priority: high
depends_on: [T-315]
files:
  - ml/scripts/
  - docs/ORACLE_PACKS/
branch: Coco/T-320
updated_at: 2026-12-24T14:15Z
---

## Ask (Coco 14:10 UTC, per Anay rotation)

Once T-316/T-317/T-318/T-319 merge: **generate batch-08 immediately** — fresh-exploration pack (rotation: 2 fresh + 1 regression; new archetypes + new contexts, blind judge-facing) **and** `batch-06-regen-v2.md` (regression on merged main) so Anay's 5 remaining thumbs-downs (rows 25/54/65/66/79) clear.

## Deliverable

- `ml/scripts/oracle_batch08.ts` → `docs/ORACLE_PACKS/batch-08.md` (fresh archetypes/contexts/dimensions; judge-facing; least-bad marked).
- Regen `oracle_batch06.ts` output → `docs/ORACLE_PACKS/batch-06-regen-v2.md` (frozen `batch-06.md` untouched) + `oracle_regression.ts` refresh (`batch-07-regression.md` / report) + `oracle_eval.ts` check: batch-06 30/30 still cleared, rows 25/54/65/66/79 clear/least-bad.
- Judges + Anay rate batch-08; batch-06-regen-v2 verdict clears T-315.
