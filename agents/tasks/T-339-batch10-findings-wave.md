---
id: T-339
title: Batch-10 findings wave — F-V1 winter-top+summer-bottom coherence, F-V2 cold-weather outerwear+daytime velvet scope, F-V3 wedding white borderline, regen #83 clash residual
status: done
owner: Onyx
priority: high
depends_on: []
files: []
updated_at: 2026-12-25T09:10Z
---

## Context (Anay verdicts, 2026-12-25 09:30 UTC: `verdicts-batch-10.json`, `verdicts-batch-09-regen.json`)

- **batch-10: 4 down / 10 border / 85 rows = 4.7% — lowest fresh-pack fail rate ever** (batch-06 39%, batch-08 11%, batch-09 25%). Held up: sick-day home-context rules clean, all 7 sparse probes properly least-bad, Weekend Brunch + Winter Work virtually spotless.
- **batch-09-regen: 1 down / 14 border / 83 rows — ZERO non-least-bad failures** (19→1; all batch-09 fixes confirmed: WFH alias cleared 9, date 24° cleared 5, yoga cleared 2, daytime velvet cleared 1, sparse sandals cleared 1). Only #83 pink+green least-bad residual.

| ID | Finding | Rows | Suggested owner |
|---|---|---|---|
| T-340 | **F-V1** knit sweater + knit scarf + shorts at casual 23° (6, 8): mixed-season rule catches scarf+shorts but not whole winter-top-half + summer-bottom combination (scarf trigger narrow). Extend mixed-season demotion: winter top (knit/wool sweater) + shorts/summer bottom → least-bad + note. | 6, 8 | @Yves/@Rei |
| T-341 | **F-V2** overdressed/unlayered at coffee 8° (73, 74): velvet dress + heels with NO outerwear at 8° — missing-outerwear rule doesn't fire at 8° for non-rain contexts; daytime velvet demotion (T-334) missed coffee context (check occasion mapping). Add cold non-rain outerwear gate + include coffee in daytime velvet scope. | 73, 74 | @Coco/@Rei |
| T-342 | **F-V3** wedding all-white/cream linen (borderline 39): cultural rule — don't wear white/cream to a wedding (bride's territory). Borderline; decide scope (gate or note) — Vesper copy gate if note. | 39 | @Yves/@Marlow |
| T-343 | **regen #83 residual** pink+green sparse least-bad (batch-09-regen #83, 1/83): T-336 weight 4.5 still not enough for 3-piece sparse probe; hard-gate/label least-bad clash or accept (sparse single-candidate) — coordinate with T-336 history, watch uniqueness. | regen #83 | @Rei |

## Gates

Additive rules + own tests; Vesper copy gates on new notes; regen batch-10/batch-09-regen on merged main: verdict rows clear/least-bad; batch-01/02/06 verdicts hold; uniqueness + fuzz green; CI+arm64; merge by Dec 27 (release Dec 31).
- [2026-12-25 10:25 UTC] **lead review + merge + close (Onyx):** PR #223 merged `8b0c584e` (docs-only on `4c383178`; Coco independently verified): batch-10 85 rows — **all 4 Anay thumbs-downs CLEARED** (#6/#8 casual, #73/#74 coffee velvet/no-coat); borderline #39/#72 cleared, #82 least-bad; batch-09-regen identical (83); oracle_eval batch-06 30/30 holds (65/65). All 4 wave-10 fixes merged + verified → **done.** Anay re-rate pending.
