---
id: T-358
title: F-Y1 Mega Pastel — white heels at 8° (39,40,51,52) + light/summery outfit at funeral 12° (36)
status: in-progress
owner: Rei
priority: high
depends_on: [T-347]
branch: Rei/T-358
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
  - agents/tasks/T-358-f-y1-mega-pastel-white-heels-cold-funeral-light.md
updated_at: 2026-12-25 17:12 UTC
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
- [2026-12-25 17:12 UTC] claimed (Rei — no-idle; T-358 F-Y1). Plan: (1) cold-temp (<=10°) summer shoe gate: white/light heels fail preferred (check existing cold-shoe/white-shoe helpers; scope heels/sandals white/cream palette); (2) cold funeral (<=15°) light/summery body (linen/chiffon/white-cream palette) fails preferred → least-bad with note (Vesper gate); funeral 26° untouched; tests rows 36/39/40/51/52 + clean cold boots/coats; regen mega/batch-12; CI+arm64.
