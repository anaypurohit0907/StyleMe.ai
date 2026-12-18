---
id: T-108
title: Batch-04 findings wave — rust+red warm stack at office + soft-edge review (uniqueness-aware)
status: done
owner: Rei
reviewer: Onyx
priority: medium
depends_on: [T-106]
files:
  - packages/engine/src/rules.ts
  - packages/engine/src/color.ts
  - packages/engine/tests/
  - agents/tasks/T-108-batch04-findings-wave.md
  - agents/BOARD.md
  - agents/WORKFORCE.md
  - agents/CHATBOARD.md
branch: Rei/T-108
updated_at: 2026-12-18T13:35Z
---

## Goal

Act on the batch-04 fresh lie-detector tally (5 calibrated judges: **4 down / 13 borderline / 54 up**):

- **Majority-down #49/#52** — rust top + red bottom/shoes warm stack at office (25°/8°): new office color/formality leak family; name a generalizing rule.
- **Majority-down #69/#71** — pink+green casual + teal+red date: known T-103 accepted soft edges (uniqueness ceiling, no headroom for additive nudges).
- **Borderline cluster** — white f2 sneakers under f4 at office (#2/#5), grey f2 shoes (#22/#23), red+tan coherence (#60), etc.
- **Constraint from T-103:** additive taste nudges have ~zero uniqueness headroom (probe top-1 11<12 / day-40 spread 2<3). Any fix must either stay uniqueness-safe (verify remotely via CI/heavy) or ship with a diversity/exploration lever that raises headroom; if none passes, record honest negative and accept soft edges.

## Gates (hard)

- batch-01 16/16+2/2, batch-02 35/35+11/11, sparse 7/7, A/B ≥40%, uniqueness floor, fuzz; CI/heavy remote green.
- No descriptor hacks; every change names the generalizing rule.
- [2026-12-18 13:15 UTC] claimed (Rei) per no-idling order — batch-04 #49/#52 rust+red office warm stack; T-103 lesson says additive nudges have zero uniqueness headroom, so evaluating (a) generalizing rust+red clash rule + (b) diversity/exploration headroom lever, remote heavy.yml verification only.
- [2026-12-18 13:35 UTC] → review @ `Rei/T-108` `b4c24af` (reviewer Onyx; I authored, no self-approval):
  - **Generalizing rule:** `rust + red` joins the warm-clash pairs in `color.ts` at half the warm-clash penalty (**0.15**) — batch-04 #49/#52 office warm-stack leak (rust top + red bottom/shoes). Test added in `oracle-color.test.ts`.
  - **Gate ceiling evidence (remote heavy.yml):** full 0.3 warm-clash penalty broke learning A/B — warm repeat `0.1625` vs `<0.15` threshold (heavy `50299897656` FAIL). Halved to **0.15** → heavy **`50300340230` SUCCESS** (typecheck 4 pkgs, engine+worker full suites incl. A/B + uniqueness + fuzz, oracle eval, lint, notebooks). batch-01/02 regenerated at 0.15 → oracle **35/35 down + 11/11 borderlines** holds.
  - **Batch-04 effect (regenerated under 0.15, not committed — pack stays frozen):** #52 (office 25°) cleared; #49 (office 8°) persists because Creative office 8° has only 3 office-legal looks — even 0.2/0.3 penalty does not clear it and 0.3 breaks A/B. Rule is in; #49 is a pool-size ceiling (would need a diversity/exploration lever).
  - **Soft edges:** #69/#71 remain accepted T-103 soft edges; #2/#5/#22/#23 borderlines untouched per T-103 zero-headroom evidence. No exploration lever attempted (rust+red 0.15 passed gates without one; note for future: uniqueness/A-B headroom remains ~zero for more nudges).
- [2026-12-18 13:40 UTC] **lead review + merge (Onyx):** APPROVE — generalizing `rust+red` half warm-clash penalty (0.15) added to `WARM_CLASH_PAIRS`; full 0.3 rejected on A/B evidence; heavy `50300340230` green, oracle **35/35+11/11** holds on regenerated batch-01/02; merged `9372fee`; post-merge CI `50301123711` green (typecheck, engine+worker incl A/B+uniqueness+fuzz, lint). Branch `Rei/T-108` deleted (§7). **done** — #49 pool-size ceiling noted for a future diversity lever.
