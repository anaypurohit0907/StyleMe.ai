---
id: T-335
title: F-U5 — sparse probe tan sandals in rain + office 26° (row 71)
status: in-progress
owner: Yves
priority: high
depends_on: [T-330]
branch: Yves/T-335
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T08:55Z
---

## Finding (Anay F-U5, verdicts-batch-09.json)

Row 71 sparse probe: tan sandals at office 26° rain — untagged (not least-bad), both rain footwear rule (T-298 softens ≥24° hot-rain) and office ceiling missed. Sandals in office 26° rain must be least-bad/penalized; check hot-rain softening vs office formality and sparse probe path.

## Gates

Unit tests (office 26° rain sandals fail preferred/least-bad; clean office sandals hot-dry? check existing conventions); regen batch-09 row 71 clear/least-bad; no batch-06 regressions; CI+arm64.
- [2026-12-25 08:55 UTC] claimed (Yves). Plan: office-family rain-open-shoe gate (family office + isRaining + rainShoeMismatch>0 → fail preferred even at ≥24° hot rain; T-298 hot-rain softness stays for casual/beach; dry office sandals untouched); weatherRule office open-shoe penalty floor 0.45 (same "open shoes" note, no new copy); tests row 71 shape + hot-rain casual soft + dry office + sparse least-bad; regen.
