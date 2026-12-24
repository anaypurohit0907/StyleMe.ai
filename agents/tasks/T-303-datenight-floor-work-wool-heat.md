---
id: T-303
title: batch-06 F-Q5/F-Q6 — date-night sloppy floor (oversized graphic tee + baggy jeans) + double wool/boots at 24° work heat check
status: backlog
owner: Yves
priority: high
depends_on: [T-301]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
  - agents/tasks/T-303-datenight-floor-work-wool-heat.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
updated_at: 2026-12-24T09:10Z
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
