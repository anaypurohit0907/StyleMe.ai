---
id: T-323
title: F-T2 — gym sandals + sun hat (batch-08 row 54)
status: backlog
owner:
priority: high
depends_on: [T-321]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-24T16:15Z
---

## Finding (Anay F-T2, verdicts-batch-08.json)

Row 54 gym 22°: teal cotton t-shirt f2 + cream linen shorts f2 + tan leather sandals f2 + cream cotton hat f2 → clean, no least-bad tag. Anay: gym athletic-subtype rule needs to check sandals + hats as gym-unfriendly.

## Ask

Extend gym occasion rule: sandals (subtype sandal/sandals) and hats (subtype hat/cap) at gym fail clean preferred (route to least-bad + penalty/note, e.g. "not gym footwear" / "leave the hat at home" — Vesper gate). Keep sneakers/running shoes + shorts/tees/leggings clean; don't break T-229 gym rules.

## Gates

Unit tests (row 54 shape fails preferred → least-bad; sneakers+tee+shorts clean); regen batch-08 row 54 clears/least-bad; no regression; Vesper gate; CI+arm64.
