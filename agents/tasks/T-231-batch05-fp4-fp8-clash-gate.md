---
id: T-231
title: T-229 F-P4 + F-P8 — persistent loud complementary clashes (pink+green, teal+red) + least-bad clash coherence
status: done
owner: Rei
reviewer: Onyx
priority: high
depends_on: [T-229]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/sparse-wardrobe.test.ts
  - packages/engine/tests/oracle-batch02.test.ts
  - agents/tasks/T-231-batch05-fp4-fp8-clash-gate.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Rei/T-231-FP4-FP8
updated_at: 2026-12-22T19:30Z
---

## Goal (Anay batch-05 F-P4 + F-P8, T-229 wave)

- **F-P4 persistent color clashes**: batch-05 rows #56 (pink top + green bottom, casual 14°) and #58 (teal top + red bottom, date 22°) still recommended clean. T-103's uniqueness-safe soft-edge was too permissive; these specific complementary pairs need a hard ban or stronger penalty.
- **F-P8 least-bad coherence miss**: row #54 (white top + green bottom + red shoes, gym 30° least-bad) reads jarring even on coherence alone; least-bad clash-family check is missing (red accent over cool green base is not in `TASTE_LOUD_PAIRS`).

## Plan

- `rules.ts`: add `["red","green"]` to `TASTE_LOUD_PAIRS` (red accent over cool green base); move `hasTasteLoudPair` preferred-pool rejection in `tasteCompatible` to ALL non-party occasions (pink+green etc. casual/office/errands/gym/beach; date teal+red) instead of only hot-errands/gym/beach; add the 3.5 loud-clash penalty + honest reason in `occasionTastePenalty` for all non-party occasions (covers least-bad coherence ranking, F-P8). Sparse 3-piece wardrobes keep returning the least-bad outfit marked `least-bad` (never empty).
- Tests: update T-100 soft-edge expectation for casual pink+green (F-P4 overrides); add clash gate/least-bad coherence tests (casual pink+green, date teal+red, gym white+green+red) + sparse fallback still non-empty.
- Gates: batch-01 16/16+2/2, batch-02 19/19+9/9, batch-04 tally holds; A/B >=40%, uniqueness green, fuzz green; remote heavy.yml + CI; lead merges sequentially (Wren F-P2 also touches tasteCompatible — rebase on main as needed).

## Log (append-only)

- [2026-12-22 19:05 UTC] claimed (Rei — T-229 F-P4 + F-P8, one clash-family branch/PR per Dec-31 deadline). Plan above; base on current main, keep rules.ts hunks minimal, remote heavy for uniqueness/A-B/fuzz.
- [2026-12-22 19:30 UTC] Rei: **implementation ready on `Rei/T-231-FP4-FP8`.** `rules.ts`: added `["red","green"]` to `TASTE_LOUD_PAIRS` (red accent over cool green, F-P8); `tasteCompatible` now rejects `hasTasteLoudPair` on every non-party occasion (casual pink+green, date teal+red; party stays color-play exception); `occasionTastePenalty` applies the 3.5 loud-clash penalty + `loud complementary clash for <occasion>` reason globally for non-party occasions (least-bad coherence). Sparse 3-piece clash wardrobes still return the least-bad outfit with the clash named (never empty). Local targeted: 8 test files / 84 pass (sparse-wardrobe 13, oracle-batch02, occasion-smart-select, color, colorimetry, heat-party, t102-fallback, weather-rule); hard_case_eval 91/91; oracle_eval 35/35+11/11. Local batch-05 regen preview: 62 rows, 2 rows changed context → least-bad (pink+green casual, teal+red date); batch-05.md NOT committed here per Onyx (Wren regenerates after all wave PRs merge). Remote heavy.yml queued.
- [2026-12-22 19:40 UTC] Rei: **CI/heavy fixes after review #103:** narrowed F-P4 gate to the two named classes only (casual pink+green, date teal+red) instead of global loud-pair rejection; removed `red+green` from `TASTE_LOUD_PAIRS` (it broke never-mix meta reporting + collapsed uniqueness pool) — F-P8 red-over-green now lives only in the least-bad `occasionTastePenalty` clash check. Local 9 files/107 pass incl. recommend neverMix; heavy rerun queued. Uniqueness remote verify pending.
- [2026-12-22 19:45 UTC] Rei: **uniqueness fix v2**: removed global 3.5 occasionTastePenalty (formalityRule calls it for every candidate → shifted learning trajectory → day-40 spread 2<3). Narrowed further: `red+green` in `TASTE_LOUD_PAIRS` consumed only by gym/beach/hot-errands loud checks (F-P8 row54 gym gets 3.5 penalty/note); F-P4 preferred gates stay exact casual pink+green / date teal+red; never-mix reporting intact. Local 9 files/107 pass; heavy rerun queued.
- [2026-12-22 19:35 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #103 merged `91e55806` (arm64 11m16s; typecheck+tests PASS; heavy `51143438677` green; conflict with #105/#106 resolved `eb2d689a`): red+green loud pair; narrow F-P4 gates (casual pink+green, date teal+red) keep uniqueness floor; F-P8 loud-clash penalty on gym/beach/hot-errands; never-mix meta intact; branch cleaned. **done.**
