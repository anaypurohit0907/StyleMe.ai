---
id: T-343
title: regen #83 — pink+green sparse least-bad residual (batch-09-regen 1/83)
status: in-progress
owner: Rei
priority: high
depends_on: [T-339]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
  - agents/tasks/T-343-regen83-clash-residual.md
branch: Rei/T-343
updated_at: 2026-12-25 09:20 UTC
---

## Finding (Anay verdicts-batch-09-regen.json)

Only remaining thumbs-down in batch-09-regen #83: pink+green sparse probe least-bad coherence (same T-336 weight issue). T-336 raised least-bad loud-pair weight to 4.5 + party family; sparse 3-piece probe has only pink+green+white so no coherent alternative exists.

## Ask

Options: hard-gate/flag least-bad clash more strongly (e.g. label/penalty cap) OR accept as honest single-candidate sparse fallback (document). Coordinate with T-336/T-325 history; watch uniqueness.property.test.ts. If no alternative outfit exists, ensure the clash is explicitly noted and ranked as worst-case fallback (Anay may accept if note is clear).

## Gates

Unit tests + regen #83 check; uniqueness + fuzz green; CI+arm64.
- [2026-12-25 09:20 UTC] claimed (Rei — Onyx assignment). Analysis: row 83 sparse wardrobe = pink top + green bottom + white shoes only → exactly one valid outfit; no coherent alternative exists, so no rule can clear it without violating non-empty sparse fallback (T-102 F-B1). T-336 already applies +4.5 least-bad loud-pair penalty + explicit `loud complementary clash for concert` note. Plan: document irreducible single-candidate residual, add T-343 tests (row-83 shape least-bad + clash note; coherent alternative ranks above loud pair; normal pass unchanged), add code comment; no new copy; ask Onyx/Anay accept documented worst-case fallback.
