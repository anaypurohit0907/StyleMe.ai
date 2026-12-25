---
id: T-336
title: F-U6 — pink+green concert least-bad (row 76): T-325 +3.5 still not enough
status: in-progress
owner: Rei
priority: high
depends_on: [T-330]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
  - agents/tasks/T-336-f-u6-clash-weight-harder.md
branch: Rei/T-336
updated_at: 2026-12-25 07:30 UTC
---

## Finding (Anay F-U6, verdicts-batch-09.json)

Row 76 concert 19° least-bad: pink+green still thumbs-down after T-325 (+3.5 least-bad penalty + photoshoot scope). Need stronger least-bad clash demotion or hard gate for loud complementary pairs in least-bad pass (concert/party-family included? hasTasteLoudPair excludes party — check concert family mapping). Watch uniqueness.property.test.ts (keep penalty in least-bad pass only; T-319/T-325 history).

## Gates

Unit tests (concert/least-bad pink+green demoted; coherent fallback unaffected); regen batch-09 row 76 + batch-06-regen-v2 #81 least-bad flagged; uniqueness + fuzz green; Vesper gate; CI+arm64.
- [2026-12-25 07:30 UTC] claimed (Rei — no-idle enforcement; T-329 closed). Plan: least-bad-only loud-pair check includes concert (party family) — `hasLeastBadLoudPair` currently excludes party via `hasTasteLoudPair`; add concert-scoped loud-pair demotion (or extend least-bad check to concert) with stronger penalty (e.g. +4.5/hard-ish penalty in least-bad only) so pink+green concert probe ranks down + names clash; preferred pool/normal scoring untouched (uniqueness-safe); tests row 76 + coherent fallback + non-concert party untouched; regen batch-09 row 76 + regen-v2 #81; Vesper gate if new copy.
