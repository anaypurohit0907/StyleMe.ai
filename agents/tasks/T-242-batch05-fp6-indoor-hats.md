---
id: T-242
title: T-229 F-P6 — indoor sun-hat block (cotton/bucket/sun hats blocked on office/date/party accessory attachment)
status: in-progress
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
updated_at: 2026-12-22T22:30Z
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
