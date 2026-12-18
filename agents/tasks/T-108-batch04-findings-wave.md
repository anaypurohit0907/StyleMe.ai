---
id: T-108
title: Batch-04 findings wave — rust+red warm stack at office + soft-edge review (uniqueness-aware)
status: in-progress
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
updated_at: 2026-12-18T13:15Z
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
