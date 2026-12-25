---
id: T-358
title: F-Y1 Mega Pastel — white heels at 8° (39,40,51,52) + light/summery outfit at funeral 12° (36)
status: backlog
owner:
priority: high
depends_on: [T-347]
branch:
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T17:05Z
---

## Finding (Anay F-Y1, verdicts-mega-pack.json)

Mega Pastel (5 downs):
- 36 funeral 12° unmarked: blue linen dress + white heels + cream jacket — far too light/summery for a cold funeral.
- 39, 40 coffee 8° and 51, 52 airport 8°: tank top / tee + jeans + white heels in 8° weather.

## Ask

1. White heels banned at cold temps (<=10°) — summer shoe family at 8° fails preferred.
2. Funeral at cold temp (12°): light/summery dress/fabric (linen/chiffon) + white/cream palette fails preferred → least-bad. Note: judges' funeral-color flag was NOT Anay's ask at 26° (batch-11) — this is specifically the COLD funeral + light summery outfit, not a general funeral color gate. Keep scope narrow: funeral + cold temp (<=15°) + linen/chiffon/white-cream body.

## Gates

Tests rows 36/39/40/51/52 fail preferred → least-bad; funeral 26° rows untouched (batch-11 funeral rows stay as Anay rated them); coffee/airport 8° with proper cold-weather outfit + boots clean; CI+arm64; Vesper copy gate.
