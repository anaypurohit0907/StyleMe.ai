---
id: T-093
title: Automated oracle — agent-ensemble judge now, Gemini judge at scale (Anay is not scoring anymore)
status: in-progress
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
updated_at: 2026-12-16T21:50Z
owner: Marlow
reviewer: Onyx
priority: critical
depends_on: [T-081]
files: []
branch: Marlow/T-093
updated_at:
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
