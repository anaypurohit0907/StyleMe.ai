---
id: T-302
title: batch-06 F-Q3/F-Q4 — velvet formality (velvet demoted at work/interview regardless of temp) + no boots at wedding/formal events
status: done
owner: Rei
priority: high
depends_on: [T-301]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
  - agents/tasks/T-302-velvet-formality-wedding-boots.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
  - agents/tasks/T-302-velvet-formality-wedding-boots.md
branch: Rei/T-302
updated_at: 2026-12-24 08:05 UTC
---

## Problem (Anay batch-06 verdict F-Q3 + F-Q4)

- **F-Q3 velvet at interview/work — 4 downs:** skin-tight velvet at interview 4° (57,60), velvet dress at work 24° (5,59). Velvet fabric-formality interaction: velvet demoted below work-formal contexts regardless of temperature.
- **F-Q4 boots at wedding — 1 down:** velvet dress + leather boots at 22° wedding (10). Occasion-specific footwear: no boots at wedding/formal events.

## Ask

- Velvet formality rule: velvet pieces in office family (work/interview/office/client-meeting/presentation/funeral?) → penalty/gate unless party/date-night; velvet dress at work blocked/least-bad; coordinate with T-300 PR #171 (office skin-tight gate; velvet non-skin-tight currently stays clean — extend).
- Wedding/formal event footwear: boots (subtype boot/boots) at wedding → penalty/gate (heels/sandals/flats preferred); keep winter/cold contexts? Anay's row 10 was 22° wedding — apply wedding family regardless of temp (or ≤?).
- Tests; add batch-06 verdict rows 5,10,57,59,60 to regression assertions (frozen 77-row pack); heavy gates.

## Gates

Rows 5/10/57/59/60 clear or least-bad; batch-06 frozen 77-row verdict rows 30 down + 12 border clear at wave end; A/B ≥40%, uniqueness, fuzz, hard-case pack.
- [2026-12-24 08:05 UTC] claimed (Rei). Plan: gate/penalize velvet body pieces across office family (work/interview/office/client-meeting/presentation/funeral; date/party untouched) + boots (subtype boot/boots) at wedding regardless of temp (date/concert/funeral untouched); update T-300 test expectation for non-skin-tight velvet at interview; new test file with verdict rows 5/10/57/59/60 regression shapes; stacked on #171.

- [2026-12-24 08:15 UTC] implemented (Rei, branch `Rei/T-302`, stacked on #171): `bootsAtWedding` helper (subtype boot/boots, wedding only; date-night/concert/funeral untouched) + `tasteCompatible` gates: office-family velvet body (`fabric.class === "velvet"`) and wedding boots; `occasionTastePenalty`: +1.2/velvet body note "velvet reads too dressy for the office", +1.4 wedding boots note "boots don't belong at a wedding"; updated T-300 test for non-skin-tight velvet interview demotion; new `tests/t302-velvet-wedding.test.ts` (6 tests covering verdict rows 5/10/57/59/60 shapes + date/party/concert/funeral allowances). Targeted 38 tests PASS locally. **Copy gate @Vesper (2 new notes):** "velvet reads too dressy for the office" · "boots don't belong at a wedding". Needs CI/heavy/arm64; merge after #171.
- [2026-12-24 11:25 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #172 landed on main `396525f1` (typecheck+tests + notebooks + arm64 11m19s PASS; rules.ts union with T-305/T-303 resolved): office-family velvet gate+penalty ("velvet reads too dressy for the office"), bootsAtWedding gate+penalty ("boots don't belong at a wedding"); tests t302-velvet-wedding. **done.**
