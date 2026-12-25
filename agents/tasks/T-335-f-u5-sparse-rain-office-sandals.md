---
id: T-335
title: F-U5 — sparse probe tan sandals in rain + office 26° (row 71)
status: done
owner: Yves
priority: high
depends_on: [T-330]
branch: Yves/T-335
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T09:40Z
---

## Finding (Anay F-U5, verdicts-batch-09.json)

Row 71 sparse probe: tan sandals at office 26° rain — untagged (not least-bad), both rain footwear rule (T-298 softens ≥24° hot-rain) and office ceiling missed. Sandals in office 26° rain must be least-bad/penalized; check hot-rain softening vs office formality and sparse probe path.

## Gates

Unit tests (office 26° rain sandals fail preferred/least-bad; clean office sandals hot-dry? check existing conventions); regen batch-09 row 71 clear/least-bad; no batch-06 regressions; CI+arm64.
- [2026-12-25 08:55 UTC] claimed (Yves). Plan: office-family rain-open-shoe gate (family office + isRaining + rainShoeMismatch>0 → fail preferred even at ≥24° hot rain; T-298 hot-rain softness stays for casual/beach; dry office sandals untouched); weatherRule office open-shoe penalty floor 0.45 (same "open shoes" note, no new copy); tests row 71 shape + hot-rain casual soft + dry office + sparse least-bad; regen.
- [2026-12-25 09:05 UTC] implemented in **PR #208** (`Yves/T-335`): office-family rain open-shoe gate (even ≥24° hot rain; T-298 softness kept casual/beach; dry office clean) + weatherRule office penalty floor 0.45 (same "open shoes" note, zero new copy). 5 new tests + targeted 62 PASS; regen batch-09 row 71 → least-bad (76 rows); batch-06-v2 identical.
- [2026-12-25 07:48 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #208 merged `e906eb62` (Vesper gate cleared; Wren APPROVE; arm64 13m9s + CI PASS): office-family rain open-shoe gate even hot, penalty floor 0.45, same note; casual/beach softness kept. **done.**
- [2026-12-25 09:40 UTC] **MERGED** e906eb62 — T-335 done.
