---
id: T-244
title: T-229 F-P5 — navy+black dark-core gate (batch-05 #13): T-085 2-color exception must not fire with a third dark neutral (brown belt)
status: done
owner: Onyx
reviewer: Rei
priority: high
depends_on: [T-229]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/t244-fp5-navy-black.test.ts
  - agents/tasks/T-244-fp5-navy-black.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Onyx/T-244-FP5
updated_at: 2026-12-22T23:05Z
---

## Problem (batch-05 #13 / Anay verdict)

Navy blazer + black dress + brown belt (office 2°) still surfaced as a clean option: the brown belt (third dark neutral, not white/cream light contrast) meant the T-085 2-color exception reasoning did not block it; colorHarmony penalties (-0.5 navy+black, -0.3 black+brown) were not enough to demote it from top-3 in the Tailored wardrobe. Verified on current main: batch-05 regen still shows `black dress + black heels + navy blazer + brown belt` as a clean row.

## Fix

`navyBlackMismatch(items)` in `packages/engine/src/rules.ts`: navy + black present, no white/cream light contrast, blackMass ≥ 0.75 and navyMass ≥ 0.75 (same mass rule as colorHarmony T-097 F-N5) → `tasteCompatible` returns false so the outfit routes to the least-bad pool with the existing colorHarmony penalty + "navy and black" reason. Lone black shoes/accessory with navy still allowed; cream/white contrast still allowed; third chromatic color unaffected (chromatic contrast breaks the dark core in colorHarmony).

## Verification

- New test `packages/engine/tests/t244-fp5-navy-black.test.ts` (4): rejects navy blazer+black dress+brown belt; allows with cream/white contrast; allows lone black shoes; sparse fallback non-empty + leastBadFallback + "navy and black" reason.
- Targeted: 6 files / 37 tests pass (incl. oracle-batch02, oracle-color, sparse-wardrobe, hard-case-pack, accessory-occasion); `hard_case_eval` 91/91; `oracle_eval` 35/35 + 11/11.
- batch-05 regen preview (not committed — Wren regenerates after wave): Tailored office 2° clean rows now cream-top variants; navy blazer + black dress + brown belt demoted (least-bad).
- Heavy.yml + CI/arm64 on PR before merge.
- [2026-12-22 23:35 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #121 merged `653d0865` after independent review by Rei; arm64 11m45s, heavy `51193251153` SUCCESS, typecheck+tests PASS; branch cleaned. **done.**
