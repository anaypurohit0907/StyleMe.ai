---
id: T-322
title: F-T1 — rain + light fabrics without outerwear at 15–16° rain (batch-08 rows 48, 56, 57)
status: done
owner: Yves
priority: high
depends_on: [T-321]
branch: Yves/T-322
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-24T17:35Z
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
- [2026-12-24 16:25 UTC] claimed (Yves per Onyx ping). Plan: `rainMissingOuterwear(items, isRaining, tempC)` gate for 10–20° rain with no outerwear → least-bad; weatherRule extra −0.35 for linen/chiffon body no-outerwear cool rain (existing −0.3/note unchanged; T-310 rain-once kept); dry/warm-rain untouched; tests rows 48/56/57 shapes + boundaries; regen.
- [2026-12-24 16:40 UTC] implemented in **PR #195** (`Yves/T-322`): `rainMissingOuterwear` gate (10–17° rain + linen/chiffon body + no outerwear → least-bad; no new strings) + weatherRule −0.35 extra; dry/warm/jacketed/cotton clean. 6 new tests + targeted 88 PASS. Regen: batch-08 rows 48/56/57 replaced by jacketed outfits (clear, 64 rows); batch-06 clean rows untouched (81→83, 2 extra least-bad pool rows); batch-06 cleared check unchanged.
- [2026-12-24 17:35 UTC] **MERGED** PR #195 (`0ab1556a`) — T-322 done.
