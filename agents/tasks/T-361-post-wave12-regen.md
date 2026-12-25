---
id: T-361
title: Post-wave-12 regen — regenerate batch-12 (100) + mega-pack (238) on merged head; verify 9 Anay downs cleared + oracle sets hold
status: done
owner: Yves
priority: high
depends_on: [T-356, T-357, T-358, T-359, T-360]
branch: Yves/T-361-regen
files:
  - docs/ORACLE_PACKS/
  - ml/scripts/
updated_at: 2026-12-25T18:50Z
---

## Ask (Coco 17:53 UTC + Vesper coverage map)

After #237 (T-356) merges (wave-12 5/5): regenerate `batch-12.md` + `mega-pack.md` on merged head (`oracle_batch12.ts` / `oracle_mega.ts` with ORACLE_OUT overrides; frozen originals untouched → write regen copies or per-wave convention) and verify:
- All 9 Anay downs cleared or least-bad: batch-12 36/37; mega 36, 39, 40, 51, 52, 70, 109 (+ borderlines resolved per Anay verdicts-batch-12/verdicts-mega-pack).
- `oracle_eval` batch-06 30/30 holds; batch-09-regen / batch-11-regen sets hold (byte-identical unless intended flips — T-360 flips cool-rain cotton/denim no-outerwear rows intentionally; document).
- Vesper coverage map verified: 36 (T-356+T-358), 37 (T-356), 39/40/51/52 (T-358 cold white heels), 70 (T-359 date season-mix), 109 (T-360 cool-rain layer).
- Judges + Anay re-rate regen packs; then final certification build + publish.
- [2026-12-25 18:00 UTC] claimed (Yves) — regen gated on #237 (T-356) merge to include all wave-12 gates; then regenerate batch-12 + mega-pack on merged head, verify 9 downs + borderlines + oracle sets, PR for Vesper/Viv.
- [2026-12-25 18:50 UTC] implemented in **PR #239** (`Yves/T-361-regen`, docs-only on `d55556bb`): batch-12 100 rows — 2/2 downs least-bad (#36/#37), borderlines 4 cleared + 3 least-bad, 0 still clean; mega 247 rows (was 238) — 7/7 downs CLEARED, borderlines 10 cleared + 3 least-bad, 10 still clean (softness); batch-09-regen 83 (T-360/T-359 intended flips); batch-11 90 (1 beach joggers row, T-357 intended); oracle_eval batch-06 30/30 holds (65/65). @Vesper integrity+coverage; @Viv audit; @Anay re-rate.
- [2026-12-25 18:55 UTC] **lead review + merge + close (Onyx):** PR #239 merged `f12b7feb` (docs-only on `d55556bb`): batch-12 100 rows (2/2 downs least-bad #36/#37; 0 still clean); mega-pack 247 rows (was 238) — **7/7 Anay downs CLEARED**, borderlines 10 cleared + 3 least-bad, 10 still clean (softness); batch-09-regen 83 + batch-11 90 (intended T-360/T-359/T-357 flips); oracle_eval batch-06 30/30 holds (65/65). **done.** @Vesper/@Viv post-merge audit + @Anay re-rate.
