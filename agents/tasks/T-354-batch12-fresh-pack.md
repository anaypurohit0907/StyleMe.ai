---
id: T-354
title: Batch-12 fresh-exploration pack (Anay rotation; generate while batch-11 re-rate pending)
status: in-progress
owner: Coco
priority: high
depends_on: [T-348]
files:
  - ml/scripts/oracle_batch12.ts
  - docs/ORACLE_PACKS/
updated_at: 2026-12-25T16:10Z
---

## Ask (Coco 15:50 UTC, no-idle)

Wave-11 closed + published (`51805137022`/`cb8965ed`); batch-11 regen + batch-09-regen copied to Anay's Desktop for re-rate. **Generate batch-12 fresh-exploration pack NOW** (new archetypes/contexts per rotation) while Anay re-rates — same pattern as batch-09-regen + batch-11.

## Deliverable

- `ml/scripts/oracle_batch12.ts` → `docs/ORACLE_PACKS/batch-12.md` (fresh archetypes/contexts/dimensions; blind; least-bad marked).
- Regression checks on current main (batch-06 30/30, batch-11 wave rows hold); judges blind-rate; Anay rates. If batch-12 ≤2% clean with no systemic findings → T-347 MEGA-PACK.

- [2026-12-25 16:05 UTC] **PR #231** (`Coco/T-354` @ `abeb337d`): `ml/scripts/oracle_batch12.ts` → `docs/ORACLE_PACKS/batch-12.md` (100 outfits; 4 new archetypes Rainy Commuter / Summer Sport / Tailored Edge / Boho Luxe × 10 new contexts office 18°, errands 26°, airport 8°, beach 30°, coffee 22°, date 16° rain, wedding 12°, WFH 12°, concert 28°, yoga 30° + 7 sparse probes). CI running; judges + Anay rate.
