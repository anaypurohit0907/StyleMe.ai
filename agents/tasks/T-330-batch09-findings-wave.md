---
id: T-330
title: Batch-09 findings wave — 19 down/14 border (F-U1 work-from-home stay-home alias dominant; date 24° ceiling, yoga, daytime velvet, sparse rain sandals, clash weight, scarf coherence)
status: done
owner: Onyx
priority: high
depends_on: []
files: []
updated_at: 2026-12-25T07:35Z
---

## Context (Anay batch-09 verdict, 2026-12-25 07:30 UTC, `verdicts-batch-09.json`)

76 rows: **19 thumbs-down / 14 borderline (25%)**. **9 of 19 downs are ONE bug: work-from-home doesn't alias stay-home** (F-U1) — fixing that mapping drops the rate to 13%. Held up: casual-friday/concert/run rain layering, party 30° spot-on. Judges' consensus (8 down) undercounted vs Anay (19).

| ID | Finding | Rows | Suggested owner |
|---|---|---|---|
| T-331 | **F-U1 DOMINANT** work-from-home → stay-home occasion family alias (stayHomeOverdressed fires for stay-home only; WFH 21° allows heels/loafers/boots/leather bags/belts/hats/scarves/evening velvet). | 9 WFH downs | @Yves/@Rei fast win |
| T-332 | **F-U2** date 24° temp-coupled formality ceiling — heavy layers at 24° wrong (velvet dress+loafers 9, joggers+boots 26, shorts+knit+boots 27, knit+scarf+boots 46, f1 tee+running+scarf 47). | 9,26,27,46,47 | @Rei |
| T-333 | **F-U3** yoga is athletic — knit/outdoor scarf + leather sneakers/shoes fail clean yoga (53,54); extend gym athletic-subtype rule to yoga. | 53,54 | @Yves |
| T-334 | **F-U4** daytime velvet demotion — skin-tight red velvet + velvet trousers + heels at day-out 22° (70); currently only demoted at interview/work. | 70 | @Rei |
| T-335 | **F-U5** sparse probe tan sandals in rain + office 26° (71) — rain footwear + office ceiling missed; sparse untagged. | 71 | @Wren |
| T-336 | **F-U6** pink+green concert least-bad (76) — T-325 +3.5 still not enough; stronger penalty or hard gate in least-bad (watch uniqueness). | 76 | @Yves |
| T-337 | **F-U7** knit scarf + cotton shorts mixed-season coherence (borderline 39,48,50,51) — warm scarf + summer garments read incoherent even in least-bad. | 39,48,50,51 | @Marlow |

## Gates (all hard)

Additive rules + own tests; Vesper copy gates on any new notes; regen batch-09/regen-v2 on merged main: all verdict rows clear/least-bad; batch-01/02/06 verdicts hold (30/30 etc.); uniqueness + fuzz green; CI+arm64; merge by Dec 27 (release Dec 31).
- [2026-12-25 08:25 UTC] **lead review + merge + close (Onyx):** PR #214 merged `3bf61024` (docs-only on `5bc43d0d`; Coco independently verified): batch-09 76→83 rows — **all 19 Anay thumbs-downs clear/least-bad (16 cleared + 3 least-bad #46/#71/#76; 0 still clean)**; batch-06-regen-v2 + batch-07-regression identical; oracle_eval batch-06 30/30 holds (65/65). All 7 wave fixes merged + verified → **done.** Anay re-rate of regen pack pending.
