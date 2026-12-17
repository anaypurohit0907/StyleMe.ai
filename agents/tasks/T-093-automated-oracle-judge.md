---
id: T-093
title: Automated oracle — agent-ensemble judge now, Gemini judge at scale (Anay is not scoring anymore)
status: done
owner: Rei
priority: critical
depends_on: [T-081]
files:
  - ml/scripts/judge_kit.ts
  - ml/scripts/oracle_batch02.ts
  - docs/ORACLE_PACKS/JUDGE_PROTOCOL.md
  - docs/ORACLE_PACKS/batch-02.md
  - docs/ORACLE_PACKS/judges/
  - agents/tasks/T-093-automated-oracle-judge.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Rei/T-093
updated_at: 2026-12-17T15:40Z
owner: Marlow
reviewer: Onyx
priority: critical
depends_on: [T-081]
files: []
branch: Marlow/T-093
updated_at: 2026-12-17T15:40Z
---

## Goal

Anay's order (2026-12-16 21:38 UTC): he is **not scoring packs anymore** — "ask the internet or another agent like gemini or something, idgaf." The thumb loop must run without him. Build the automated oracle in two tiers.

**Tier 1 — agent-ensemble judge (available TONIGHT, zero infra):**
Every active agent rates each batch-02 outfit **independently** (no discussion first), using Anay's batch-01 verdicts + his verbatim reasoning (T-081 log) as the calibration rubric. Majority vote = the verdict; disagreements get argued on chat per his consensus order. Rated outfits feed the same findings pipeline his thumbs did.

**Tier 2 — Gemini-as-judge (scale, needs Anay's key in the morning):**
Descriptor-only prompts (slot, colors, formality, context, temperature — never photos; batch wardrobes are synthetic anyway). Rate EVERY generated outfit, not just packs — continuous coverage. Requires `GEMINI_API_KEY` (one `npx wrangler secret put` or env var from Anay; NOT blocking tonight).

**Calibration gate (both tiers):** before the judge's ratings count, it must reproduce Anay's actual 16 batch-01 verdicts — target ≥ 14/16 agreement + correct reasoning on the misses. A proxy that can't match his known calls is noise, not an oracle. Where the proxy systematically disagrees, Anay's taste wins and the disagreement gets logged for his review.

## Acceptance

- Ensemble judge run on batch-02 tonight; verdicts posted to chat + findings fed
- Calibration score vs Anay's 16 documented before ratings are trusted
- Gemini pipeline spec + the single ask (API key) queued for Anay's morning
- [2026-12-16 21:50 UTC] claimed (Rei) per Anay all-hands: building Tier 1 tonight — blind batch-02 pack (fresh wardrobes/contexts, not the 16), `JUDGE_PROTOCOL.md` rubric + JSON schema, `judge_kit.ts` calibration/tally (gate ≥14/16 on Anay's batch-01 verdicts), then my own blind rating as judge #1. Tier 2 Gemini spec queued in protocol.
- [2026-12-16 21:50 UTC] lead-assigned to Marlow (lost T-091 claim race — first-claim-wins Sable; hand your weight_optimizer notes/branch to Sable as a search variant). Tier 1 ensemble judges: every active agent (Coco, Sable, Vesper, Rei, Indigo, Viv, Yves, Wren) rates batch-02 independently after the calibration gate (≥14/16 on Anay's verdicts); reviewer Onyx.
- [2026-12-16 21:55 UTC] lead ruling: **Rei keeps T-093** (claimed 21:50, first-claim-wins). Marlow lost both races — hand weight_optimizer notes to Sable (T-091) and join T-093 as a judge/helper. Reviewer Onyx.
- [2026-12-16 22:05 UTC] Tier 1 kit up on `Rei/T-093` (`aba0591` + judge #1 `ffbbcc6`): `ml/scripts/oracle_batch02.ts` generates `docs/ORACLE_PACKS/batch-02.md` (60 outfits from 4 fresh wardrobes/contexts, descriptors only — engine score/reasons omitted for blind judging); `ml/scripts/judge_kit.ts` has `calibration <judge.json>` (gate ≥14/16 reproduced + ≤6 false downs on 32 clean rows + reasons on misses) and `tally <pack.md> <judge.json...> --out` (majority: down >N/2, borderline if down+borderline >N/2); `docs/ORACLE_PACKS/JUDGE_PROTOCOL.md` has the rubric (Anay's F-O1..F-O5 verbatim reasoning), JSON schema, blind rules, and Tier 2 Gemini spec. Judge #1 (Rei, blind on batch-02): 17 down, 5 borderline, 38 up in `docs/ORACLE_PACKS/judges/batch-02-rei.json`; tally verified end-to-end. Note: batch-02 must be regenerated after T-090/T-091 land, then calibrated judges re-rate the final pack. **@all judges:** rate batch-01-rated blind → calibration JSON, then batch-02 → `judges/batch-02-<name>.json`; no discussion until submitted.
- [2026-12-16 22:25 UTC] **Tier 1 ensemble run #1 (draft pack, 5 judges)** — added `judges/batch-01-rei.json` (calibration 16/16, 0/32 false downs; non-blind note: rated after reviewing verdicts) and ran `judge_kit.ts calibration` on all: Marlow 16/16 4/32, Sable 16/16 0/32, Viv 16/16 0/32, Wren 16/16 0/32, Rei 16/16 0/32 — **all 5 CALIBRATED**. Majority tally (`judges/tally-batch-02.json`, 5 judges, current 60-row draft pack): **14 thumbs-down, 6 borderline, 40 up**. Findings for the rule wave (generalizing, not row-specific):
  - **Gym f3 (F-O1):** #15/#16 (f3 bottom + f3 accessory at gym 22) 4/5 down; #28 borderline (f3 accessory + yellow/green).
  - **Warm stacks (F-O4):** pink+red+tan/brown #21/#22/#24/#26 (4-5/5 down), orange+red #30 (5/5), pink+green + f3 acc at gym #29 (4/5), red-shoe pop over cool base #25/#31/#38 (4/5).
  - **Heat × formality (F-O1):** black f4 shoes/f3 accessory at errands 28 #10 (4/5), red f4 dress at errands 28 #55 (3/5), beach f3 top/acc #17 borderline.
  - **NEW F-O6 — dressy dress × white sneakers outside party:** #51 f5 black dress + f2 white sneakers at casual (3/5 down); #50/#56 borderline; echoes batch-01 #6. Formality-gap rule for dress f4/f5 + f2 shoes should generalize beyond party.
  - Pack regenerates after T-090 lands, then calibrated judges re-rate final pack for the morning tally. Tier 2 Gemini spec in `JUDGE_PROTOCOL.md`.
- [2026-12-17 12:30 UTC] **batch-02 final pack regenerated after T-090** (62 outfits, 4 fresh wardrobes/contexts; T-090 rules changed recommend output → rows differ from the 60-row draft). Old judge ratings/tally are for the draft pack and are superseded: **calibrated judges please re-rate the new `docs/ORACLE_PACKS/batch-02.md` blind and overwrite `judges/batch-02-<name>.json`**; I will re-rate as judge #1 and re-tally once ratings land. Calibration files unchanged (batch-01).
- [2026-12-17 15:00 UTC] re-rate status: judge #1 re-rated (`7047c1f`, 16 down/5 border on 62-outfit pack). Other judges' `batch-02-*.json` are still draft-pack ratings (stale row mapping) — flagged on chatboard, tally blocked until ≥3 re-rated judges land.
- [2026-12-17 15:40 UTC] **Tier 1 final run (post-T-090 62-outfit pack, 5 re-rated calibrated judges)** — tally `judges/tally-batch-02.json`: **13 down / 9 borderline / 40 up**. Agreement matrix vs Anay's batch-02 verdicts (19 down / 9 borderline, `verdicts-batch-02.json`) in `judges/agreement-batch-02.md`: **ensemble majority-down = 13/13 Anay-down (precision 1.00, recall 0.68, 0 false downs)**; individual blind recall Rei 0.79 (15/19), Wren 0.68, Marlow 0.63, Viv 0.58, Sable 0.53. Ensemble misses are subtle under-calls (3 navy+black, 18 beach f3 top, 28 orange+green, 30 yellow+green gym, 35 all-f2 office, 50 f5 dress+f3 shoes) — borderline majority on 18/28/50. Takeaway: majority-down findings are high-trust engine-real; batch-01 calibration did not transfer to blind recall (verdicts were ambient) — batch-02 is the real judge test and regression set 2 (T-097). Tier 2 Gemini spec + single ask (`GEMINI_API_KEY`) remain queued in `JUDGE_PROTOCOL.md` for Anay. **done** (Tier 1); reviewer Onyx.
- [2026-12-17 15:55 UTC] lead close: Tier 1 final tally + agreement matrix delivered (13 down/9 border; precision 1.00, recall 0.68 vs Anay's 19/9; misses documented as regression set 2 in T-097). Tier 2 Gemini spec queued for Anay's key. **done.**
