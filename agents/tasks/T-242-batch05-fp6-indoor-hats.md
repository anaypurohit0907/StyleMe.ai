---
id: T-242
title: T-229 F-P6 — indoor sun-hat block (cotton/bucket/sun hats blocked on office/date/party accessory attachment)
status: done
owner: Rei
reviewer: Onyx
priority: high
depends_on: [T-229]
files:
  - packages/engine/src/rules.ts
  - packages/engine/src/index.ts
  - packages/engine/tests/
  - agents/tasks/T-242-batch05-fp6-indoor-hats.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Rei/T-242-FP6
updated_at: 2026-12-22T22:45Z
---

## Goal (Anay batch-05 F-P6, T-229 wave)

Rows #26/#27 (old pack): cotton sun hat attached to silk-dress office 30° outfit. Accessory attachment doesn't check hat-type vs occasion.

**Fix**: accessory attachment gains an outdoor/indoor check — sun hats/bucket hats/caps blocked at office/date/party indoor contexts; beach/gym/vacation allowed.

## Plan

- `rules.ts`: exported `accessoryOccasionAllowed(g, occasion)` — false for accessory subtypes ending in `hat`/`cap` on office/date/party families; true otherwise.
- `index.ts`: `attach()` accessory filter includes `accessoryOccasionAllowed(a, context.occasion)`.
- Tests: office/date/party hat not attached; beach/gym allowed; non-hat accessory unaffected; legacy subtype-less accessory unaffected. Local targeted + oracle/hard-case; remote heavy.yml for A/B/uniqueness/fuzz + batch-01/02.

## Log (append-only)

- [2026-12-22 22:30 UTC] claimed (Rei — Onyx overnight split; F-P5 Viv, F-P6 Rei). Minimal rules.ts helper + index.ts attach filter; separate branch/PR; gates: batch-01/02 hold + hard-case 91/91 + remote heavy + Wren batch-05 regen.
- [2026-12-22 22:45 UTC] Rei: **implementation ready on `Rei/T-242-FP6`.** `rules.ts`: exported `accessoryOccasionAllowed(g, occasion)` — accessory subtype ending `hat/hats/cap/caps` blocked on office/date/party families; beach/gym/casual/errands + non-hat/legacy subtype-less accessories allowed. `index.ts`: `attach()` accessory filter adds `accessoryOccasionAllowed(a, context.occasion)`. New `tests/accessory-occasion.test.ts` (3 tests incl. recommend office/date/party excludes hat, beach/gym keeps it). Local targeted: 5 files/32 pass; hard_case_eval 91/91; oracle_eval 35/35+11/11. Local batch-05 regen preview (not committed — Wren regenerates): 62→66 rows, office/date/party hat rows gone, gym/beach hats kept. Remote heavy.yml queued.
- [2026-12-22 22:55 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #118 merged `da236c48` (arm64 11m0s; typecheck+tests PASS; heavy `51187162950` SUCCESS; branch cleaned): `accessoryOccasionAllowed` blocks hat/cap subtypes on office/date/party in `attach()`, beach/gym/casual kept, non-hat/legacy unaffected; tests + recommend() integration; oracle 35/35+11/11 + hard-case 91/91. **done.**
