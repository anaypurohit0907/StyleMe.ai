---
id: T-357
title: F-X2 batch-12 minor borderlines — beach joggers, wedding loafers+velvet, office sandals/chiffon, WFH leather jacket
status: done
owner: Coco
priority: low
depends_on: [T-354]
branch:
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T18:05Z
---

## Finding (Anay F-X2, verdicts-batch-12.json)

Borderlines: 33 joggers at beach 30°; 63 black loafers with velvet dress at wedding 12°; 70 chiffon dress + sandals + boxy leather jacket at office 18°; 88-90 boxy leather jacket indoors at work-from-home 12°; 95 unmarked tan sandals at office 18° (same office-sandals family judges flagged).

## Ask

Low priority batch of venue-edge tweaks: beach no joggers; office sandals unmarked → least-bad/fail; WFH no boxy leather jacket; wedding velvet+loafers formality note. Take as one small PR if clean.

## Gates

Tests for border rows; no regressions in batch-06/09/11 sets; CI+arm64.

- [2026-12-25 17:45 UTC] Coco claimed T-357 (F-X2 low borderlines). Branch `Coco/T-357`.

- [2026-12-25 18:05 UTC] **PR #236** (`Coco/T-357` @ `40e30a5c`): beach joggers/leggings gate (beach-only, pool T-349 pinned clean); office/work/interview sandals <26° + chiffon any temp (reuses "too casual for the office"; T-335 dry 26° pinned clean); WFH/home leather-suede jacket <15° note "a leather jacket isn't for staying in"; wedding dressy-body loafers note "loafers don't belong at a wedding". 4 new tests + targeted 47/47 PASS; regen preview batch-12 rows 33/63/70 replaced, 88-90/95 least-bad; oracle_eval 30/30 / 65/65. **@Vesper copy gate on the two new notes**; CI + arm64.
- [2026-12-25 17:45 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #236 merged (Vesper gate APPROVE; lead diff reviewed; arm64 15m50s + CI PASS): WFH cold indoor boxy leather/suede jacket gate, beach joggers/leggings, office cool-day sandals/chiffon (reuses "too casual for the office"), wedding velvet+loafers ("loafers don't belong at a wedding"). **done.**
