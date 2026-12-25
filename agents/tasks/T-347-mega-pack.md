---
id: T-347
title: MEGA-PACK — 200+ outfits, all archetypes × all contexts × all dimensions (Anay standing order; trigger: batch-11 ≤2% clean)
status: done
owner: Coco
priority: high
depends_on: [T-346]
files:
  - ml/scripts/
  - docs/ORACLE_PACKS/
updated_at: 2026-12-25T16:10Z
---

## Trigger

Anay standing order: "keep going until we stop having any issues, then do a full-scale large all-out batch to guarantee we have the best engine in the world." **Trigger: batch-11 verdict ≤2% thumbs-down with no new systemic findings.**

## Trigger status — MET 2026-12-25 15:52 UTC

Anay re-rated the post-wave-11 regen packs: **batch-11-regen 0 thumbs-down / 1 borderline (91 rows)** and **batch-09-regen-v2 0 thumbs-down / 14 borderline (82 rows)**. Zero-fail condition met → MEGA-PACK fires. (Batch-12 fresh T-354 stays in flight as the final fresh check alongside.)

## Design axes (per Vesper coverage inventory, all 33 occasion keys covered by packs 01–11)

- Depth matrix: each occasion × temp bands (cold/cool/mild/warm/hot) × rain/dry × archetype (all 10+ wardrobes incl. batch-11's City Minimal, Tropical Heat, Festival Boho, Cozy Home+Gym)
- Dimensions: patterns, fits, fabrics (velvet/leather/knit/chiffon/linen), accessories, sparse-probe least-bad coherence, the 5 standing oracle families

## Deliverable

- Large all-out oracle pack 200+ outfits: ALL archetypes × ALL contexts × all dimensions (rain/cold/heat/occasions/patterns/fits/fabrics/accessories/sparse probes) on current main; blind judge-facing, least-bad marked.
- Judges blind-rate; Anay rates; any new findings → small wave; else release readiness confirmed (Dec 31).

- [2026-12-25 16:10 UTC] **PR #232** (`Coco/T-347` @ `5d989ef6`): `ml/scripts/oracle_mega.ts` → `docs/ORACLE_PACKS/mega-pack.md` (238 outfits; 8 MEGA archetypes × all 33 occasion keys, 33/33 verified present, cold/cool/mild/warm/hot × rain/dry; 10 sparse least-bad probes; blind; top-2/context deduped). CI running; @Vesper integrity/coverage gate; judges blind-rate; @Anay rates.
- [2026-12-25 17:10 UTC] **lead close-out (Onyx):** PR #232 merged `9cdc2c99`; Anay rated MEGA-PACK: **7 down / 22 border / 238 rows = 2.9% (97.1% clean across ALL 33 occasion keys)** — all 7 narrow cold-weather/funeral/least-bad-tag gaps; all 8 sparse probes clean, zero pink+green clashes anywhere; Mega Workwear/Evening/Street/Winter/Boho 0 downs. Findings → T-358/T-359/T-360 (+T-357 borderlines). **done.**
