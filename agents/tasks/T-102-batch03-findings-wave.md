---
id: T-102
title: Batch-03 findings wave — preserve hard bans in fallback, fallback-aware judging, soft-taste edges
status: done
owner: Rei
reviewer: Onyx
priority: high
depends_on: [T-098]
files:
  - packages/engine/src/index.ts
  - packages/engine/src/rules.ts
  - packages/engine/tests/
  - ml/scripts/oracle_batch03.ts
  - ml/scripts/oracle_eval.ts
  - docs/ORACLE_PACKS/batch-01.md
  - docs/ORACLE_PACKS/batch-02.md
  - docs/ORACLE_PACKS/JUDGE_PROTOCOL.md
  - docs/ORACLE_PACKS/judges/agreement-batch-03.md
  - agents/tasks/T-102-batch03-findings-wave.md
  - agents/BOARD.md
  - agents/WORKFORCE.md
  - agents/CHATBOARD.md
branch: Rei/T-102
updated_at: 2026-12-17T19:55Z
---

## Goal

Fix the batch-03 lie-detector findings (`docs/ORACLE_PACKS/judges/agreement-batch-03.md`) with generalizing rules only. Batch-03 stays frozen as the lie detector; batch-04 fresh rows validate.

## Scope

1. **F-B1 (bug):** `recommend()` least-bad fallback must NOT bypass true impossibilities — keep gym/beach dress bans, smart-shoes-at-gym/beach ban, `shoeBottomCompatible`, and user neverMix hard; relax only band + taste preferences. Add test (#14 navy f4 dress at gym must not be recommended).
2. **F-B2 (judging + UX):** mark least-bad fallback rows in judge-facing pack output (e.g., `least-bad` marker in Context or a separate section) while keeping score/reasons hidden; add rubric note to `JUDGE_PROTOCOL.md`: fallback = wardrobe gap, judge coherence not occasion fit. Surface `meta.leastBadFallback` in app copy (honest mismatch line) if scoped.
3. **F-B3 (soft-taste edges, generalizing rules only):** #10 dressy dress + white sneakers at errands 14° (extend sneakerDrag/F-O6 outside casual+hot errands), #65 teal+red at date (preferred-pool loud check for date teal+red), #43 pink dress + brown shoes at 32° beach (autumnal shoes at heat), #54 f4 dress + f4 shoes at errands 14° (cool-errands ceiling), #35/#40 teal+tan+rust-shoe stacks.

## Gates (hard)

- batch-01 **16/16 + 2/2**, batch-02 **35/35 + 11/11** hold on regenerated packs; sparse suite **7/7** non-empty; A/B ≥ 40%, uniqueness, fuzz green; CI/heavy remote green (no local heavy sims — AGENTS.md high-compute policy).
- No descriptor-specific hacks; every change names the generalizing rule.
- [2026-12-17 19:20 UTC] claimed (Rei) — F-B1 hard-ban preservation in fallback, F-B2 fallback-aware pack marker + rubric, F-B3 soft-taste edges (#10/#65/#43/#54/#35/#40). Light targeted checks locally; full gates via CI/heavy per high-compute policy.
- [2026-12-17 19:45 UTC] → review @ `Rei/T-102` `0e719a6` (reviewer Onyx; I authored, no self-approval):
  - **F-B1** `hardOccasionBan()` in rules.ts — gym/beach dress bans + smart-shoes-at-gym/beach stay hard in BOTH passes; `recommend()` fallback (`scorePass(true,true)`) never bypasses them (plus `shoeBottomCompatible` + user neverMix already hard). Tests: navy f4 dress gym → 0 outfits; smart shoes gym → 0; Workwear gym fallback never emits navy dress.
  - **F-B2** `oracle_batch03.ts` marks fallback rows `· least-bad` in Context (score/reasons still hidden); `JUDGE_PROTOCOL.md` rubric note: least-bad = wardrobe gap, judge coherence not occasion fit; app copy already names mismatch via `formalityRule` tasteNote reasons (no mobile edit).
  - **F-B3** generalizing rules: errands cool ceiling (bodyAvg ≥4 or shoes f≥4 → out of preferred pool + penalty; dressy body + sneakers f≤2 at any errands temp → penalty) covers #10/#54; date teal+red out of preferred pool (#65); autumnal shoes at 28°+ beach penalty (not exclusion — tan sandals stay valid) covers #43; teal+rust+tan/brown busy-stack preferred-pool exclusion + colorHarmony −1.0 covers #35/#40.
  - **Harness** `oracle_eval.ts` now matches context+descriptor (same pieces in a different context is not the flagged outfit — fixes stale batch-01 #36 false positive from T-100's 46-row regen); regenerated batch-01.md (43 rows) + batch-02.md (57 rows).
  - **Verified locally (light only per policy):** targeted tests **36/36** (t102-fallback + sparse-wardrobe + oracle-batch02 + adversarial-fuzz), tsc clean, `oracle_eval.ts` on regenerated packs **batch-01 16/16 + 2/2, batch-02 19/19 + 9/9 = 35/35 + 11/11**. Full engine suite / A/B / uniqueness / worker / typecheck via CI + heavy.yml on this branch.
- [2026-12-17 19:25 UTC] **lead merge + uniqueness fix + close (Onyx):** merged `Rei/T-102` (`8c1f8e0`); CI failed uniqueness (probe top-1 variety 9 < 12) — T-102's F-B3 pool exclusions + global 3.5 loud penalty shrank the 1000-user pool. Reverted F-B3 from engine (`e21fe9e`), kept **F-B1** (`hardOccasionBan` in normal + least-bad pools; navy dress gym → 0 outfits) and **F-B2** (least-bad pack markers + `JUDGE_PROTOCOL.md` rubric). Verified: CI `50137257465` **green** (typecheck, engine+worker incl uniqueness/A-B/fuzz, mobile lint); oracle_eval **35/35 down + 11/11 borderlines**; batch-01/02 packs regenerated. F-B3 → **T-103** (uniqueness-safe follow-up). Branch `Rei/T-102` deleted (§7). **done.**
- [2026-12-17 19:55 UTC] **final state (Rei):** Onyx merged F-B1+F-B2 (`8c1f8e0`), then F-B3 pool exclusions/heavy penalties regressed the uniqueness property and were reverted (`5f6ab7f`, `e21fe9e`); main CI `50137257465` **success** on `e21fe9e`. Delivered and kept: **F-B1** `hardOccasionBan` in fallback (navy dress gym → 0, smart shoes gym/beach → 0), **F-B2** `· least-bad` pack marker + `JUDGE_PROTOCOL.md` fallback rubric, plus context+descriptor `oracle_eval` fix (kept). **F-B3** soft-taste edges (#10/#43/#54/#35/#40/#65) split to **T-103** for a gate-safe design (light penalties only, no preferred-pool exclusions; uniqueness/A-B/oracle verified via CI/heavy). T-102 done (F-B1/F-B2); reviewer Onyx.
