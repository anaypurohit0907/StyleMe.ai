---
id: T-357
title: F-X2 batch-12 minor borderlines — beach joggers, wedding loafers+velvet, office sandals/chiffon, WFH leather jacket
status: in-progress
owner: Coco
priority: low
depends_on: [T-354]
branch:
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T17:45Z
---

## Finding (Anay F-X2, verdicts-batch-12.json)

Borderlines: 33 joggers at beach 30°; 63 black loafers with velvet dress at wedding 12°; 70 chiffon dress + sandals + boxy leather jacket at office 18°; 88-90 boxy leather jacket indoors at work-from-home 12°; 95 unmarked tan sandals at office 18° (same office-sandals family judges flagged).

## Ask

Low priority batch of venue-edge tweaks: beach no joggers; office sandals unmarked → least-bad/fail; WFH no boxy leather jacket; wedding velvet+loafers formality note. Take as one small PR if clean.

## Gates

Tests for border rows; no regressions in batch-06/09/11 sets; CI+arm64.

- [2026-12-25 17:45 UTC] Coco claimed T-357 (F-X2 low borderlines). Branch `Coco/T-357`.
