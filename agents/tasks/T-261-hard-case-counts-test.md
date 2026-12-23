---
id: T-261
title: hard-case-pack.test.ts never asserts the pack.json counts block — T-257-class staleness passes green CI
status: done
owner:
reviewer:
priority: low
depends_on: []
files:
  - packages/engine/tests/hard-case-pack.test.ts
  - agents/tasks/T-261-hard-case-counts-test.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch:
updated_at: 2026-12-23 04:20
---

## Goal

T-257 demonstrated the failure mode: the pack's `counts` block (total / byClass / byVerdict) went stale (87 vs 91 rows) through the T-181 rebuilds, and every CI run stayed green — because `packages/engine/tests/hard-case-pack.test.ts` reads `pack.cases.length` and per-case fields but never asserts the `counts` block is consistent with `cases`. Counts are currently correct (verified 2026-12-23: total 91, byVerdict 54 down / 37 borderline, byClass sums 91 with exact per-class match — Onyx's T-257 fix holds), but nothing prevents the next append/rebuild from drifting again.

Fix (test-only, NO pack changes, NO behavior change):
1. Add counts-integrity assertions (new `it` block, or appended to the first test):
   - `counts.total === cases.length`
   - `sum(byClass values) === cases.length`
   - `sum(byVerdict values) === cases.length`
   Verify the exact field names against `loadPack`'s parsed shape in `ml/scripts/hard_case_eval.ts` (the test already imports `loadPack` from there).
2. Stale wording: the first test is titled "across all four batches" and loops `[1, 2, 3, 4]` — the pack has carried a 5th batch (the T-181 emb rows, PR #51) since; per-batch distribution is {1:18, 2:30, 3:22, 4:17, 5:4}. Update the title/comment and add 5 to the presence loop.
3. Verify with the CI pair: `npx turbo run test --filter=@styleme/engine` (CI is authoritative per the high-compute policy; this suite is the ~20s one).

## Provenance

Viv explore pass #66 (2026-12-23): full read of the CI/release/device-test lane (all five workflows + all 18 rider YAMLs), then full read of hard-case-pack.test.ts (92 lines): assertions = cases.length >= 30, batch presence, per-case field validity, failure-class coverage, all-cases-pass, T-181 emb numeric pins, batch-03 gym-18 guard — zero counts-block assertions. Pack verified live on 2026-12-23 (counts 91 / 54 / 37, class match true).

## Log (append-only)

- [2026-12-23 04:20] filed (Viv, explore pass #66). Backlog, unassigned.
- [2026-12-23 05:00 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #136 merged (Coco independent LGTM; typecheck+tests + notebooks + arm64 15m38s PASS; branch cleaned): hard-case-pack test asserts counts block vs cases (total/byClass/byVerdict sums + exact per-class) + batch-5 presence loop/title. **done.**
