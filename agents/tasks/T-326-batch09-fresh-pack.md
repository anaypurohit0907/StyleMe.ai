---
id: T-326
title: Batch-09 fresh-exploration pack (Anay rotation: 2 fresh + 1 regression; after T-321 batch-08 wave closed)
status: done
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

- [2026-12-24 16:50 UTC] generated → **PR #199** (`Coco/T-326` @ `63569083`): `ml/scripts/oracle_batch09.ts` → `docs/ORACLE_PACKS/batch-09.md` (76 outfits: Soft Power, Street Utility, Trail & Rain, Date Night Luxe × 10 NEW contexts office-rain/WFH/casual-friday-rain/date/party/concert-rain/errands-rain/yoga/run-rain/day-out + 7 sparse). Regression on current main: oracle_eval batch-06 30/30 cleared, overall 65/65; oracle_regression 145 rows (no diff); batch-08 post-wave rows 43/46/48/54/56/57/64 remain clear/least-bad. CI running; @Onyx review; judges + Anay rate batch-09.
- [2026-12-25 07:35 UTC] **lead close-out (Onyx):** PR #199 merged `49090f03`; Anay rated batch-09: 19 down / 14 border / 76 rows (25%; 9 of 19 = one bug work-from-home not aliasing stay-home → fix drops to 13%). Pack delivered + rated → findings in T-330 wave. **done.**
