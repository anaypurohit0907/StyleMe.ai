---
id: T-343
title: regen #83 — pink+green sparse least-bad residual (batch-09-regen 1/83)
status: backlog
owner:
priority: high
depends_on: [T-339]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T09:10Z
---

## Finding (Anay verdicts-batch-09-regen.json)

Only remaining thumbs-down in batch-09-regen #83: pink+green sparse probe least-bad coherence (same T-336 weight issue). T-336 raised least-bad loud-pair weight to 4.5 + party family; sparse 3-piece probe has only pink+green+white so no coherent alternative exists.

## Ask

Options: hard-gate/flag least-bad clash more strongly (e.g. label/penalty cap) OR accept as honest single-candidate sparse fallback (document). Coordinate with T-336/T-325 history; watch uniqueness.property.test.ts. If no alternative outfit exists, ensure the clash is explicitly noted and ranked as worst-case fallback (Anay may accept if note is clear).

## Gates

Unit tests + regen #83 check; uniqueness + fuzz green; CI+arm64.
