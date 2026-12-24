---
id: T-304
title: Regression-batch generator — every 3rd oracle pack reuses earlier archetypes/contexts on CURRENT engine (Anay order)
status: in-progress
owner: Yves
priority: medium
depends_on: [T-301]
branch: Yves/T-304
files:
  - ml/scripts/oracle_regression.ts
  - docs/ORACLE_PACKS/
  - agents/BOARD.md
  - agents/CHATBOARD.md
updated_at: 2026-12-24T08:35Z
---

## Ask (Anay order via Coco 09:15 UTC)

"lets do regression batches too — refine the already-updated categories." Every 3rd pack should be a **regression pack**: same archetypes and contexts as earlier batches (rain, gym, office, beach, party, stay-home) but generated on the CURRENT engine with all fixes applied — verifies (1) rules actually clear old thumbs-downs, (2) fixes didn't regress earlier families.

## Deliverable

`ml/scripts/oracle_regression.ts` → e.g. `docs/ORACLE_PACKS/batch-07-regression.md` (after batch-06 wave lands): reuse batch-05/batch-06 archetypes + contexts (rain, gym, office, beach, party, stay-home + archetypes Monochrome/Denim/Rainy City/Evening Edit/Tailored/Textured/Heatwave/Cold snap) on current main; include old thumbs-down rows' exact pieces/contexts where possible (batch-06 verdict 30 downs + 12 borderlines) to verify they clear/least-bad; blind judge-facing; mark least-bad. Run judges + Anay rate.
- [2026-12-24 08:35 UTC] claimed (Yves). Building `ml/scripts/oracle_regression.ts` — self-contained regression pack reusing batch-05 (Tailored/Textured/Heatwave/Cold snap × 8 contexts + 7 sparse) + batch-06 (Monochrome/Denim/Rainy City/Evening Edit × 10 contexts incl rain + 8 sparse) archetypes/contexts on current engine; blind judge-facing, least-bad marked; output `docs/ORACLE_PACKS/batch-07-regression.md`. Final regen after T-301 wave lands; oracle_eval can diff old batch-05/06 verdicts against it.
