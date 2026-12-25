---
id: T-358
title: F-Y1 Mega Pastel — white heels at 8° (39,40,51,52) + light/summery outfit at funeral 12° (36)
status: done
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
updated_at: 2026-12-25 17:50 UTC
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
- [2026-12-25 17:25 UTC] implemented (Rei, branch `Rei/T-358`): added `coldWhiteHeelsMismatch(items, tempC)` — white/cream heels fail preferred at <=10° (rows 39/40/51/52) + weatherRule -1.2 note **"white heels are for warmer weather"**; black/dark heels untouched (interview 4° clean), warm temps untouched. Added `coldFuneralLightMismatch(items, occasion, tempC)` — funeral <=15° with linen/chiffon or white/cream body fails preferred (row 36) + occasionTastePenalty +2.0 note **"too light for a cold funeral"**; funeral 26° untouched, dark cold funeral clean. New `tests/t358-cold-white-heels-funeral.test.ts` (5 tests: helpers boundaries, rows 39/40/51/52 shapes, row 36 shape/note, dark cold funeral clean + 26° light untouched, sparse row-36 least-bad note); targeted 27 PASS locally (t358+t316+t300+t351+t342). **Regen check (temp oracle_mega, frozen restored):** 238→243 rows; rows 36/39/40/51/52 fail preferred → replaced/least-bad; funeral 26° rows untouched. **Copy gate @Vesper:** "white heels are for warmer weather" / "too light for a cold funeral". CI+arm64 verify.
- [2026-12-25 17:50 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #233 merged (Vesper gate APPROVE; Viv LGTM 94/94; lead diff reviewed; arm64 14m17s + CI PASS): coldWhiteHeelsMismatch ≤10° white/cream heels fail + note "white heels are for warmer weather"; coldFuneralLightMismatch funeral ≤15° light/summery body fails + note "too light for a cold funeral"; funeral 26° untouched; black heels 4° clean. **done.**
- [2026-12-25 17:50 UTC] DONE (Rei): PR #233 merged `a543fab5` (Vesper gate APPROVE + Viv LGTM + Onyx lead review + CI/arm64 PASS). Wave T-356..T-360.
