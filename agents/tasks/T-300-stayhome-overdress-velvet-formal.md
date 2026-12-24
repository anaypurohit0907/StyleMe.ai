---
id: T-300
title: batch-06 — stay-home × evening/fancy wardrobe (no overdress signal) + skin-tight velvet at interview/work
status: done
owner: Rei
priority: medium
depends_on: [T-297]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
  - docs/ORACLE_PACKS/batch-06-regen.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
  - agents/tasks/T-300-stayhome-overdress-velvet-formal.md
branch: Rei/T-300
updated_at: 2026-12-24 08:00 UTC
---

## Problem (batch-06 judges)

1. **Stay-home × evening/fancy wardrobe** — row 70 red velvet + silk + sandals + bag at home (down); 18/19 leather bag at home borderline; no least-bad marker and no stay-home loungewear signal.
2. **Skin-tight velvet at interview/work** — rows 57/60 (skin-tight red velvet at interview/work) down; floral silk interview borderline (55); velvet at cool-temp interview/work mostly borderline.
3. **Least-bad coherence sweater+sandals season mix** (rows 28, 76) — same knit/sandal class previously flagged.
4. **Pink+green F-O4** (row 77 sparse travel) — check clash gate applies on sparse path (T-231 F-P4/P8).

## Ask

- Stay-home/comfort context: penalize high-formality/velvet/silk/heels; prefer loungewear/casual (note if least-bad).
- Formal occasion × skin-tight/velvet: formality/occasion penalty or gate (interview/work conservative), keep party/date-night allowed.
- Sweater + sandals season mix: note/penalty if trivial.
- Verify pink+green clash gate on sparse/least-bad path (T-231) — row 77.
Tests + batch-06 regen + judges re-rate + heavy gates.
- [2026-12-24 07:40 UTC] claimed (Rei). Plan: inspect weatherRule/occasion/coherence rules; add conservative stay-home comfort penalty (high-formality/velvet/silk/heels/bag at stay-home), formal-occasion conservative gate for skin-tight/velvet (interview/work/funeral; keep party/date-night), sweater+sandals season-mix coherence note/penalty, verify T-231 pink+green clash on sparse path; targeted engine tests; regen batch-06 + re-rate; heavy gates. Pre-launch quality gate; merge when ready (does not block publish of 51529153786 unless lead wants it in launch build).
- [2026-12-24 07:50 UTC] implemented (Rei, branch `Rei/T-300`): (1) stay-home/sick-day: `tasteCompatible` rejects `stayHomeOverdressed` (body avg>=4, velvet/silk/lace/chiffon body, heels/f4 shoes); `occasionTastePenalty` adds 1.2/body + 0.8/shoes + note "too dressed up for staying in"; `accessoryOccasionAllowed` skips accessories at home (no leather bag on couch). (2) office family: `tasteCompatible` rejects skin-tight body; penalty 1.4/piece + note "skin-tight pieces read too bold for the office"; non-skin-tight velvet/silk stays clean; date/party untouched. (3) `weatherRule`: sweater/knit/wool body + sandals penalty -1.2 + note "a sweater with sandals mixes seasons" (ranks boots/sneakers above sandals in least-bad). (4) errands/travel family: pink+green preferred-pool gate (sparse row 77 now least-bad with colorRule clash note). New tests `tests/t300-batch06-clusters.test.ts` (8 tests) + targeted 45+ tests PASS. **Regen batch-06 = 82 rows** (+5 stay-home rows surfaced because accessory skip stops cross-archetype dedupe collisions in Monochrome/Denim/Rainy/Evening); judges re-rate needed on new numbering. **Copy gate @Vesper (3 new notes):** "too dressed up for staying in" · "skin-tight pieces read too bold for the office" · "a sweater with sandals mixes seasons".
- [2026-12-24 08:00 UTC] **frozen-pack fix (Onyx 09:10 UTC):** reverted `docs/ORACLE_PACKS/batch-06.md` to the frozen 77-row verdict reference (Anay row numbers); the 82-row regen output moved to `docs/ORACLE_PACKS/batch-06-regen.md`. Engine/tests unchanged; heavy GREEN + arm64 SUCCESS on prior head, new doc-only commit re-verifies CI.
- [2026-12-24 10:45 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #171 landed on main `47ce4736` (Vesper gate all 3 notes APPROVE; heavy GREEN; arm64 11m33s + CI PASS; weatherRule conflict with T-298 resolved union): stay-home overdress gate, office skin-tight penalty, sweater+sandals mix, travel/errands pink+green gate; frozen 77-row batch-06 kept, 82-row regen → batch-06-regen.md. **done.**
