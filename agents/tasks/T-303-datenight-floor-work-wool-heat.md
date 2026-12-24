---
id: T-303
title: batch-06 F-Q5/F-Q6 — date-night sloppy floor (oversized graphic tee + baggy jeans) + double wool/boots at 24° work heat check
status: done
owner: Yves
priority: high
depends_on: [T-301]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
  - agents/tasks/T-303-datenight-floor-work-wool-heat.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Yves/T-303
updated_at: 2026-12-24T13:30Z
---

## Problem (Anay batch-06 verdict F-Q5 + F-Q6)

- **F-Q5 date-night sloppy floor — 1 down:** oversized graphic tee + baggy jeans at date-night (33). Date-night formality floor should catch "too sloppy" — graphic tees + baggy fits below f2 blocked/penalized.
- **F-Q6 persistent clash — 2 downs:** pink+green at travel (77 — T-300 PR #171 covers errands/travel pink+green preferred gate; verify sparse row 77 clears/least-bad) and **double wool + boots at 24° work (44)** — heat-fabric rule should catch this; verify existing heatFabric rule scope at 24° work (confident wool fabric both pieces + boots) and widen if needed.

## Ask

- Date-night formality floor: date-night/date-night/date? (Anay row 33 date-night): graphic tee + baggy jeans (fit baggy/oversized, pattern graphic, formality ≤2) → penalty/gate; keep casual date jeans+t-shirt acceptable (only sloppy combo).
- Verify/widen heatFabric rule for row 44 (wool coat/trousers + boots at 24° work) — if engine returns it clean, extend heat×wool scope.
- Coordinate with T-300 PR #171 (pink+green) and T-301 regression rows.
- Tests; add rows 33,44,77 to regression; heavy gates.

## Gates

Rows 33/44/77 clear or least-bad; batch-06 frozen 77-row verdict rows 30 down + 12 border clear at wave end; A/B ≥40%, uniqueness, fuzz, hard-case pack.
- [2026-12-24 09:20 UTC] claimed (Yves). Plan: (1) F-Q5 date family — tasteCompatible gate + occasionTastePenalty note for graphic tee + baggy/oversized body (plain jeans+t-shirt stays clean); (2) F-Q6a heatFabricMismatch: 24–25° band returns count only when ≥2 confident heavy pieces (wool+wool+boots row 44 gates → least-bad; single wool at 24° stays clean); (3) row 77 pink+green travel covered by Rei T-300 PR #171 (verify once merged). Tests t303 + targeted run; heavy gates via CI.
- [2026-12-24 13:30 UTC] implemented in **PR #173** (`Yves/T-303`): (1) F-Q5 date-family `dateSloppyMismatch` gate + penalty/note "too sloppy for a date" — graphic tee + baggy/oversized body at bodyAvg ≤2 fails preferred pool (row 33); plain tee + regular jeans clean; date-family scoped. (2) F-Q6 `heatFabricMismatch` narrow 24–25° band: count returned only with ≥2 confident wool pieces (row 44 = wool sweater + wool trousers + boot → 3, gates least-bad + "heavy fabrics for the heat"); single wool / knit+wool (rows 43/45) stays clean; ≥26° unchanged. (3) Row 77 travel pink+green = Rei T-300 PR #171 (open, verify post-merge). Tests: `tests/t303-datenight-sloppy-heat.test.ts` 12 new + targeted cold-fabric/t244/t246/t229/weather-rule 71 passed. Copy gate @Vesper/@Sable: "too sloppy for a date"; @Onyx review/merge order with #171 (adjacent rules.ts hunks).
- [2026-12-24 11:10 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #173 landed on main `c6232f31` (Vesper copy gate APPROVE; arm64 20m16s + CI PASS; rules.ts union with T-300 functions resolved): date-night sloppy floor (graphic tee + baggy/oversized bodyAvg≤2) + 24–25° double-wool heat band. **done.**
