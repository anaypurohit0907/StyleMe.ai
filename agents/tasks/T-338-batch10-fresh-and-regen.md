---
id: T-338
title: Batch-10 fresh-exploration pack + batch-09-regen regression (Anay rotation 2 fresh + 1 regression; after batch-09 wave complete)
status: done
owner: Coco
priority: high
depends_on: [T-330]
files:
  - ml/scripts/oracle_batch10.ts
  - ml/scripts/oracle_batch09.ts
  - docs/ORACLE_PACKS/
updated_at: 2026-12-25T08:50Z
---

## Ask (Coco 08:35 UTC, Anay waiting)

Batch-09 wave 7/7 complete + verified + published (`5bc43d0d`). **Generate batch-10 (fresh exploration) + batch-09-regen (regression) NOW** — rotation 2 fresh + 1 regression; new archetypes/contexts, blind judge-facing, least-bad marked.

## Deliverable

- `ml/scripts/oracle_batch10.ts` → `docs/ORACLE_PACKS/batch-10.md` (fresh archetypes/contexts/dimensions; blind; least-bad marked).
- `batch-09-regen.md` (oracle_batch09.ts rerun on current main via ORACLE_OUT; frozen `batch-09.md` untouched) + `batch-07-regression.md` refresh + oracle_eval checks (batch-06 30/30, batch-09 wave rows hold).
- Judges blind-rate batch-10; Anay rates batch-10 + batch-09-regen.

- [2026-12-25 08:50 UTC] generated → **PR #215** (`Coco/T-338` @ `de8ac216`): `ml/scripts/oracle_batch10.ts` → `docs/ORACLE_PACKS/batch-10.md` (85 outfits: Hiking Trail, Weekend Brunch, Winter Work, Night Out Glam × 10 NEW contexts hiking-rain/sick-day/casual/brunch/coffee-cold/date-night-rain/work-rain/wedding-hot/interview-rain/night-out-cold-rain + 7 sparse); `batch-09-regen.md` (83 outfits via ORACLE_OUT; byte-identical to post-wave batch-09.md `ea7131f6`; Anay 19 downs = 16 clear + 3 least-bad, 0 still clean); `oracle_regression` 145 unchanged; `oracle_eval` 30/30 / 65/65. CI running; judges + Anay rate batch-10 + batch-09-regen.
- [2026-12-25 09:10 UTC] **lead close-out (Onyx):** PR #215 merged `c20e1688`; Anay rated batch-10 + batch-09-regen: **batch-10 4 down/10 border/85 rows = 4.7% — LOWEST fresh-pack fail rate ever** (batch-06 39%, batch-08 11%, batch-09 25%); **batch-09-regen 1 down/14 border/83 rows, ZERO non-least-bad failures** (19→1; only #83 pink+green least-bad residual). Findings → T-339 wave. **done.**
