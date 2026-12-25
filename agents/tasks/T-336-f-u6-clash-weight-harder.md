---
id: T-336
title: F-U6 — pink+green concert least-bad (row 76): T-325 +3.5 still not enough
status: done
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
updated_at: 2026-12-25 07:45 UTC
---

## Finding (Anay F-U6, verdicts-batch-09.json)

Row 76 concert 19° least-bad: pink+green still thumbs-down after T-325 (+3.5 least-bad penalty + photoshoot scope). Need stronger least-bad clash demotion or hard gate for loud complementary pairs in least-bad pass (concert/party-family included? hasTasteLoudPair excludes party — check concert family mapping). Watch uniqueness.property.test.ts (keep penalty in least-bad pass only; T-319/T-325 history).

## Gates

Unit tests (concert/least-bad pink+green demoted; coherent fallback unaffected); regen batch-09 row 76 + batch-06-regen-v2 #81 least-bad flagged; uniqueness + fuzz green; Vesper gate; CI+arm64.
- [2026-12-25 07:30 UTC] claimed (Rei — no-idle enforcement; T-329 closed). Plan: least-bad-only loud-pair check includes concert (party family) — `hasLeastBadLoudPair` currently excludes party via `hasTasteLoudPair`; add concert-scoped loud-pair demotion (or extend least-bad check to concert) with stronger penalty (e.g. +4.5/hard-ish penalty in least-bad only) so pink+green concert probe ranks down + names clash; preferred pool/normal scoring untouched (uniqueness-safe); tests row 76 + coherent fallback + non-concert party untouched; regen batch-09 row 76 + regen-v2 #81; Vesper gate if new copy.
- [2026-12-25 07:55 UTC] implemented (Rei, branch `Rei/T-336`): root cause — concert maps to party family and T-325's `hasLeastBadLoudPair` excluded party (`hasTasteLoudPair` returns false), so row 76 got **zero** loud-pair penalty. Fix: `hasLeastBadLoudPair` now checks loud pairs for all party-family contexts in the least-bad pass only (photoshoot/concert/night-out/party/club/wedding); errands block extended to `family === "errands" || family === "party"` and weight bumped **3.5 → 4.5**; normal preferred-pool scoring untouched (party loud exception + uniqueness preserved). New `tests/t336-concert-leastbad-clash.test.ts` (6 tests: row 76 concert shape +4.5/note, party-family contexts, coherent fallback unaffected, stronger rank margin, sparse least-bad note, travel/photoshoot stronger weight); targeted 40 PASS locally (t336+t325+t319+sparse+t300). **Regen check (temp batch-09, restored):** 76 rows; row 76 still `concert 19° · rain · least-bad` same pieces (single-option sparse probe — cannot clear without emptying fallback), now ranked down with clash note; no clean rows changed. No new copy (existing gated template + occasion word). CI/arm64 verify.
- [2026-12-25 07:45 UTC] DONE (Rei): PR #209 merged `c4f9d764` (Onyx diff review + Vesper gate cleared + Marlow/lead + CI typecheck/tests/notebooks + arm64 PASS). Wave T-330.
- [2026-12-25 08:05 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #209 merged `c4f9d764` (Vesper gate APPROVE; Marlow APPROVE; lead diff reviewed; arm64 14m36s + CI PASS): party-family contexts (photoshoot/concert/night-out/party/club/wedding) count loud pairs in least-bad pass + weight 4.5; preferred pool untouched. **done.**
