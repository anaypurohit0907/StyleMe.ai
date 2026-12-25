---
id: T-337
title: F-U7 — knit scarf + cotton shorts mixed-season coherence (borderline 39, 48, 50, 51)
status: done
owner: Yves
priority: high
depends_on: [T-330]
branch: Yves/T-337
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T09:30Z
---

## Finding (Anay F-U7, verdicts-batch-09.json)

Knit scarf with cotton shorts coherence (borderline 39, 48, 50, 51): mixed-season accessories (warm scarf + summer garments) read incoherent even in least-bad rows. Add mixed-season coherence demotion/note (warm knit/wool scarf with shorts/summer fabrics; least-bad ranking + honest note, Vesper gate).

## Gates

Unit tests (knit scarf + cotton shorts demoted/noted; cold outfit scarf+trousers clean); regen batch-09 rows 39/48/50/51 least-bad/clear; no batch-06 regressions; Vesper gate; CI+arm64.
- [2026-12-25 09:15 UTC] claimed (Yves). Plan: least-bad-only mixed-season coherence — confident knit/wool scarf accessory + shorts subtype or linen/chiffon body → +2.4 penalty + note "a knit scarf with summer pieces mixes seasons" (Vesper gate); cold scarf+trousers clean; normal pass untouched (uniqueness-safe); tests rows 39/48/50/51 + cold clean; regen batch-09; no batch-06 regressions.
- [2026-12-25 09:30 UTC] implemented in **PR #210** (`Yves/T-337`): `mixedSeasonScarf` least-bad-only +2.4 + note "a knit scarf with summer pieces mixes seasons"; cold scarf+trousers clean, silk/shorts-only clean, normal pass untouched. 5 new tests + targeted 26 PASS; regen batch-09 76→74 (rows 39/48/50/51 scarf+shorts rows replaced/cleared); batch-06-regen-v2 identical. @Vesper copy gate on the note.
- [2026-12-25 09:50 UTC] PR #210 was closed accidentally (reopen API failed) → branch rebased onto main (T-336 weight-4.5 conflict resolved, both blocks intact; 18 targeted tests PASS) and reopened as **PR #212** (clean/mergeable).
- [2026-12-25 08:15 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #212 merged `5bc43d0d` (supersedes #210; conflict union with #209 resolved + gym-family scope guard; Vesper gate APPROVE; Marlow + Viv LGTM; arm64 15m45s + CI PASS): least-bad-only mixedSeasonScarf knit/wool scarf + shorts/linen-chiffon +2.4 + note; cold scarf+trousers clean. **done.**
