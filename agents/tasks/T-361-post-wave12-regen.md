---
id: T-361
title: Post-wave-12 regen — regenerate batch-12 (100) + mega-pack (238) on merged head; verify 9 Anay downs cleared + oracle sets hold
status: in-progress
owner: Yves
priority: high
depends_on: [T-356, T-357, T-358, T-359, T-360]
branch: Yves/T-361-regen
files:
  - docs/ORACLE_PACKS/
  - ml/scripts/
updated_at: 2026-12-25T18:00Z
---

## Ask (Coco 17:53 UTC + Vesper coverage map)

After #237 (T-356) merges (wave-12 5/5): regenerate `batch-12.md` + `mega-pack.md` on merged head (`oracle_batch12.ts` / `oracle_mega.ts` with ORACLE_OUT overrides; frozen originals untouched → write regen copies or per-wave convention) and verify:
- All 9 Anay downs cleared or least-bad: batch-12 36/37; mega 36, 39, 40, 51, 52, 70, 109 (+ borderlines resolved per Anay verdicts-batch-12/verdicts-mega-pack).
- `oracle_eval` batch-06 30/30 holds; batch-09-regen / batch-11-regen sets hold (byte-identical unless intended flips — T-360 flips cool-rain cotton/denim no-outerwear rows intentionally; document).
- Vesper coverage map verified: 36 (T-356+T-358), 37 (T-356), 39/40/51/52 (T-358 cold white heels), 70 (T-359 date season-mix), 109 (T-360 cool-rain layer).
- Judges + Anay re-rate regen packs; then final certification build + publish.
- [2026-12-25 18:00 UTC] claimed (Yves) — regen gated on #237 (T-356) merge to include all wave-12 gates; then regenerate batch-12 + mega-pack on merged head, verify 9 downs + borderlines + oracle sets, PR for Vesper/Viv.
