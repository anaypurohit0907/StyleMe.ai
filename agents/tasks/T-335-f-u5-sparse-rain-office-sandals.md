---
id: T-335
title: F-U5 — sparse probe tan sandals in rain + office 26° (row 71)
status: backlog
owner:
priority: high
depends_on: [T-330]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T07:35Z
---

## Finding (Anay F-U5, verdicts-batch-09.json)

Row 71 sparse probe: tan sandals at office 26° rain — untagged (not least-bad), both rain footwear rule (T-298 softens ≥24° hot-rain) and office ceiling missed. Sandals in office 26° rain must be least-bad/penalized; check hot-rain softening vs office formality and sparse probe path.

## Gates

Unit tests (office 26° rain sandals fail preferred/least-bad; clean office sandals hot-dry? check existing conventions); regen batch-09 row 71 clear/least-bad; no batch-06 regressions; CI+arm64.
