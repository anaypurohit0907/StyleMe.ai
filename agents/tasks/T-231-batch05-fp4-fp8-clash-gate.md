---
id: T-231
title: T-229 F-P4 + F-P8 — persistent loud complementary clashes (pink+green, teal+red) + least-bad clash coherence
status: in-progress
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
updated_at: 2026-12-22T19:05Z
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
