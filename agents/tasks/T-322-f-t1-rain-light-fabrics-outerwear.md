---
id: T-322
title: F-T1 — rain + light fabrics without outerwear at 15–16° rain (batch-08 rows 48, 56, 57)
status: backlog
owner:
priority: high
depends_on: [T-321]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-24T16:15Z
---

## Finding (Anay F-T1, verdicts-batch-08.json)

- Row 48 coffee 15° rain: white linen dress f2 + brown leather boots + canvas bag (no outerwear) → clean.
- Row 56 airport 16° rain: white linen dress f2 + brown boots + cream hat (no outerwear) → clean.
- Row 57 airport 16° rain: teal chiffon dress f3 + brown boots + cream hat (no outerwear) → clean.
- Anay: rain outerwear rule doesn't fire strongly enough for lightweight fabrics; needs `rainMissingOuterwear` gate/penalty for 15–16° rain (linen/chiffon + no jacket → not clean preferred, least-bad + honest note).

## Ask

Add/extend rain outerwear rule: when `isRaining`, temp roughly 10–20°, body includes light fabric (linen/chiffon) or no outerwear at all → stronger penalty + preferred-pool gate/least-bad routing; note (Vesper gate, e.g. "no cover for the rain"). Don't double-penalize existing "no cover for the rain" note (T-310 rain-once rule). Keep dry/warm rain contexts clean (hot-rain ≥24° softer per T-298).

## Gates

Unit tests (rows 48/56/57 shapes fail preferred → least-bad; jacket + linen at rain stays clean); regen batch-08 rows clear/least-bad; no regression batch-06 30/30; Vesper gate; CI+arm64.
