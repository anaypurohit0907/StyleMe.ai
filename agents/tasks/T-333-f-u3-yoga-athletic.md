---
id: T-333
title: F-U3 — yoga athletic context: scarf + leather sneakers/shoes fail clean (rows 53, 54)
status: backlog
owner:
priority: high
depends_on: [T-330]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T07:35Z
---

## Finding (Anay F-U3, verdicts-batch-09.json)

Yoga 21° rows 53/54: knit scarf + leather sneakers / leather shoes read wrong — yoga is an athletic context; outdoor scarves and leather footwear don't belong. Extend gym athletic-subtype rule (T-229/T-323) to yoga: scarves/hats/leather shoes/sandals fail clean preferred → least-bad; sneakers/tees/leggings clean.

## Gates

Unit tests (yoga scarf+leather fail preferred; yoga tee+leggings+sneakers clean); regen batch-09 rows 53/54 clear/least-bad; no gym regressions; Vesper gate; CI+arm64.
