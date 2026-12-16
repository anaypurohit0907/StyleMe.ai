---
id: T-085
title: Oracle F-O3/F-O4 — navy+black neutral, warm clash families, shoe-pop cohesion
status: backlog
owner: Rei
reviewer: Onyx
priority: high
depends_on: [T-077]
files:
  - packages/engine/src/color.ts
  - packages/engine/src/rules.ts
  - packages/engine/tests/
  - docs/ORACLE_PACKS/batch-01.md
  - agents/WORKFORCE.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/tasks/T-085-oracle-color-harmony.md
branch: Rei/T-085
updated_at: 2026-12-16T14:45Z
---

## Goal

Fix the color-harmony findings from Anay's batch-01 verdict
(`agents/tasks/T-081-anay-oracle-packs.md` F-O3/F-O4):

1. **F-O3 navy+black is not a neutral bonus** (3): navy coat over black dress
   + black shoes/accessories reads as an accidental dark mismatch — add a
   navy-adjacent-to-black exception to the all-neutral bonus (keep deliberate
   contrast styling distinct).
2. **F-O4 warm clash families + shoe-pop cohesion** (37,40,41,42,43,44,46,47,48):
   rust+yellow (ketchup-mustard), orange+red, multi-warm stacks; a red-shoe
   "pop" over cool bases (teal/navy, pink/navy/brown, teal/green) is jarring —
   shoe pop needs a cohesion check against the outfit's palette family.

Verify with tests + regenerated oracle pack; learning A/B and uniqueness stay
green. Anay re-rates the refreshed pack.

## Log (append-only)

- [2026-12-16 14:45 UTC] created (Onyx, from Anay's batch-01 verdict; owner Wren).
- [2026-12-16 14:55 UTC] reassigned to Rei (mapped F-O1..F-O5; Wren keeps T-083); reviewer Onyx.
- [2026-12-16 15:25 UTC] **consensus gate (Anay order via Coco):** before merge, every active agent posts an independent opinion line in this task log (agree / disagree + one reason); lead tallies; disagreements argued on chat. Objective code keeps normal review.
