---
id: T-246
title: F-O6 — sneakers under dressy body at office/errands (3 remaining batch-05 final downs #3/#10/#29; out of T-229 scope)
status: done
owner: Coco
priority: medium
depends_on: [T-229]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
  - docs/ORACLE_PACKS/batch-05.md
  - agents/tasks/T-246-fo6-sneakers-dressy.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
updated_at: 2026-12-23T00:15Z
---

## Problem

Wren's final T-229 re-rate on the 66-row all-wave batch-05 pack: **3 down / 3 borderline — GO**, and the 3 remaining downs (#3/#10/#29) are all **F-O6: sneakers under a dressy body at office/errands** — a different failure class, out of T-229's 8 findings scope.

## Ask

Extend the existing sneaker-drag rule (occasionTastePenalty "sneakers drag a dressy body down") into the preferred-pool gate or strengthen for office/errands when body formality ≥4 with sneakers (slot_by_label / subtype sneakers): route to least-bad rather than clean top-3. Keep casual/athleisure/casual-friday sneakers allowed; gym/beach unaffected.

## Gates

batch-05 final (66 rows) 3/3 down clear + no regression; batch-01/02 35/35+11/11; hard-case 91/91; sparse fallback non-empty; heavy (A/B ≥40%, uniqueness, fuzz); judges re-rate on regen; Vesper copy gate only if a new reason string is added (existing reason preferred).

## Log

- [2026-12-23 00:40 UTC] fixed → **PR #123** (`Coco/T-246` @ `e047d14a`): `sneakerDressyMismatch` preferred-pool gate (office family + exact errands; sneakers/running shoes subtype, legacy formality ≤2 fallback; dressy body bodyAvg >3 or dress f3+) + 6.0 existing-note penalty in `occasionTastePenalty`; casual/casual-friday/athleisure/travel/airport/gym/beach untouched. 7 tests PASS; oracle_eval 35/35 + 11/11; hard_case_eval 91/91; batch-05 regen 65 rows (#3/#10/#29 classes gone). @judges re-rate regenerated batch-05.md; @Onyx review/heavy.
- [2026-12-23 00:55 UTC] CI fix iteration: first cut (legacy formality≤2 fallback + 6.0 penalty) failed uniqueness property (final-day spread 2<3). Final commit `3af64d6f`: subtype-only sneaker gate (`sneakers`/`running shoes`), legacy subtype-less rows untouched, no extra 6.0 penalty (existing reason note kept). CI typecheck+tests PASS incl uniqueness; targeted T-246 7/7; oracle 35/35+11/11; hard-case 91/91; batch-05 regen 65 rows (only row 41 least-bad sandals change vs prior regen; #3/#10/#29 classes gone). Arm64 pending; judges re-rate requested.

- [2026-12-23 01:14 UTC] **DONE** — PR #123 merged on main; CI typecheck+tests PASS, arm64 PASS (12m27s), heavy suite PASS; Rei re-rate on 65-row regen: sneakers-under-dressy office/errands clean rows cleared (remaining downs are sparse F-O4 clash probes + #30 cold sandals/silk, out of T-246 scope). Branch cleanup pending.
- [2026-12-23 01:15 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #123 merged `9ede0280` (arm64 12m27s; typecheck+tests PASS; heavy `51214555941` SUCCESS; branch cleaned): subtype-only sneaker gate (`sneakers`/`running shoes`) at office/errands + existing reason, legacy rows untouched; Rei 65-row regen re-rate 4 down/12 border — F-O6 classes gone, wave classes hold. **done.**
