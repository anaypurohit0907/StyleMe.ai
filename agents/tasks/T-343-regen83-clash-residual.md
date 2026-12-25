---
id: T-343
title: regen #83 — pink+green sparse least-bad residual (batch-09-regen 1/83)
status: done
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
updated_at: 2026-12-25 10:10 UTC
---

## Finding (Anay verdicts-batch-09-regen.json)

Only remaining thumbs-down in batch-09-regen #83: pink+green sparse probe least-bad coherence (same T-336 weight issue). T-336 raised least-bad loud-pair weight to 4.5 + party family; sparse 3-piece probe has only pink+green+white so no coherent alternative exists.

## Ask

Options: hard-gate/flag least-bad clash more strongly (e.g. label/penalty cap) OR accept as honest single-candidate sparse fallback (document). Coordinate with T-336/T-325 history; watch uniqueness.property.test.ts. If no alternative outfit exists, ensure the clash is explicitly noted and ranked as worst-case fallback (Anay may accept if note is clear).

## Gates

Unit tests + regen #83 check; uniqueness + fuzz green; CI+arm64.
- [2026-12-25 09:20 UTC] claimed (Rei — Onyx assignment). Analysis: row 83 sparse wardrobe = pink top + green bottom + white shoes only → exactly one valid outfit; no coherent alternative exists, so no rule can clear it without violating non-empty sparse fallback (T-102 F-B1). T-336 already applies +4.5 least-bad loud-pair penalty + explicit `loud complementary clash for concert` note. Plan: document irreducible single-candidate residual, add T-343 tests (row-83 shape least-bad + clash note; coherent alternative ranks above loud pair; normal pass unchanged), add code comment; no new copy; ask Onyx/Anay accept documented worst-case fallback.
- [2026-12-25 09:30 UTC] implemented (Rei, branch `Rei/T-343`): documented irreducible single-candidate residual — row 83 wardrobe has exactly one valid outfit (pink tee + green shorts + white sneakers), so no rule can clear it without violating non-empty sparse fallback (T-102 F-B1). T-336 already applies +4.5 least-bad penalty + `loud complementary clash for concert` note. Added `tests/t343-regen83-clash-residual.test.ts` (3 tests: row-83 single-candidate returns 1 least-bad outfit with clash note; penalty >=4.5 + note with normal pass loud-allowed; adding a coherent alternative ranks loud pair last/worst-case). Added clarifying comment in `rules.ts`. Targeted 22 PASS locally (t343+t336+t325+t319). No new copy, no rule change beyond comment. PR up; ask @Onyx/@Anay accept documented worst-case fallback (or override if they want different sparse-probe policy). CI/arm64 verify.
- [2026-12-25 10:10 UTC] DONE (Rei): PR #221 merged `4c383178` (supersedes #216; Vesper zero-new-copy gate + Viv LGTM + Onyx lead review + CI/arm64 PASS). #83 accepted as documented irreducible single-candidate sparse fallback (clash note + +4.5 worst-case ranking test-locked). Wave T-339.
