---
id: T-348
title: Batch-11 findings wave — F-W1 pool venue ceiling, F-W2 warm-rain sandals + knit/jacket over shorts, F-W3 stay-home outerwear/leather sneakers, F-W4 least-bad clash gate 3rd occurrence, F-W5 festival vibe borderline
status: done
owner: Onyx
priority: high
depends_on: []
files: []
updated_at: 2026-12-25T14:30Z
---

## Context (Anay verdict, 2026-12-25 14:25 UTC, `verdicts-batch-11.json`)

91 rows: **14 thumbs-down / 6 borderline (15.4% fresh)** — batch-11 added 10 brand-new contexts; fail rate rose on untested venues as expected. Held up: presentation 16° rain (18-20), festival 16° rain (6-7/47-49/73-75), gym 30° (70-72), travel 26° (36/58-60/83) clean + cohesive. **≤2% MEGA-PACK trigger NOT met** → T-347 stays backlog.

**Judge calibration (Anay explicit):** judges' loudest class was funeral COLOR (white/cream/red/floral) but **Anay did NOT thumbs-down funeral color rows (only 88 coherence)** → **do NOT build a funeral color gate**; record as judge over-flag/latitude. Pool context gap (Rei) + warm-rain sandals (multiple judges) matched Anay.

| ID | Finding | Rows | Suggested owner |
|---|---|---|---|
| T-349 | **F-W1** pool 18° venue ceiling: tailored wool coat + knit scarf + jeans (1), boxy leather jacket (40-42), jeans (67); border 68/69 shorts/joggers+cotton jacket. Pool = swim-adjacent/light layers only — no tailored coats/wool/scarf/jeans/leather outerwear. | 1,40,41,42,67 | @Rei/@Yves |
| T-350 | **F-W2** rainy-day 24° rain: (a) sandals in rain at warm temps (35,57,90) — rain footwear rule must fire at ANY temp (sandals banned in rain regardless of ≥24° softness); (b) knit sweater + leather jacket over cotton shorts at 24° warm rain (56,82) — knit+jacket over shorts demotion. | 35,56,57,82,90 | @Yves/@Wren |
| T-351 | **F-W3** stay-home 10°: tailored tan wool coat + white leather sneakers indoors (11,12,13); border 79-81 relaxed cotton jacket+jeans/joggers+sneakers. Home-family outerwear gate: no tailored wool coat, no leather sneakers; relaxed indoor layers only. | 11,12,13 | @Coco/@Rei |
| T-352 | **F-W4** least-bad pink+green clash 3rd occurrence (batch-11 row 88 funeral 26° least-bad: pink floral chiffon blouse + green silk skirt; after batch-09 #83, batch-10 #82). T-343 weight still not enough — least-bad clash needs stronger/hard gate. | 88 | @Rei |
| T-353 | **F-W5** festival 16° rain borderline (5): tailored wool coat + knit scarf + loafers with cotton tee + slim wool skirt — vibe/formality clash (tailored office outerwear at festival). Borderline — decide scope. | 5 | @Marlow/@Yves |

## Gates

Additive rules + own tests; Vesper copy gates on new notes; regen batch-11 + batch-10/regen on merged main: verdict rows clear/least-bad; batch-01/02/06 verdicts hold; uniqueness + fuzz green; CI+arm64; merge by Dec 27 (release Dec 31). **No funeral color gate (judge over-flag).**
- [2026-12-25 15:25 UTC] **lead review + merge + close (Onyx):** PR #230 merged `c11746da` (docs-only on `cb8965ed`; Coco independently verified): batch-11 91 rows — **14/14 Anay thumbs-downs clear/least-bad (7 cleared + 7 least-bad; 0 still clean)**; borderlines 6/6 clear/least-bad; batch-10 byte-identical (85); batch-09-regen 83→82 (pink+green row removed by T-352 hard gate — expected); oracle_eval batch-06 30/30 holds (65/65). All 5 wave-11 fixes merged + verified → **done.** Anay re-rate pending.
