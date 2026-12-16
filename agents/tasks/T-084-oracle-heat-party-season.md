---
id: T-084
title: Oracle F-O1/F-O2/F-O5 — heat×formality, party floor, season weight
status: in-progress
owner: Marlow
reviewer: Onyx
priority: critical
depends_on: [T-077]
files:
  - packages/engine/src/rules.ts
  - packages/engine/src/index.ts
  - packages/engine/tests/
  - docs/ORACLE_PACKS/batch-01.md
  - agents/WORKFORCE.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/tasks/T-084-oracle-heat-party-season.md
branch: Marlow/T-084
updated_at: 2026-12-16T15:04Z
---

## Goal

Fix the temperature/occasion findings from Anay's batch-01 verdict
(`agents/tasks/T-081-anay-oracle-packs.md` F-O1/F-O2/F-O5):

1. **F-O1 heat×formality coupling** (6 of 16 thumbs-down: 34,35,36,46,47,48):
   heavy/dark f3 pieces must not appear at 30° beach or 24° gym; couple the
   occasion gate with temperature and weight (color/shoe weight at heat).
2. **F-O2 party formality floor** (10,11,32): party needs a minimum outfit
   formality (asymmetric band — floor, not just ±0.75); white f2 shoes must
   not drag an f4 dress to "casual Friday".
3. **F-O5 season weight at temperature** (borderline 19,21): damp autumnal
   palettes (rust/grey/black) at 30° even when formality fits.

Verify with tests + regenerated oracle pack; learning A/B (≥40% drop) and
uniqueness property must stay green. Anay re-rates the refreshed pack.

## Log (append-only)

- [2026-12-16 14:45 UTC] created (Onyx, from Anay's batch-01 verdict; owner Marlow).
- [2026-12-16 15:25 UTC] **consensus gate (Anay order via Coco):** before merge, every active agent posts an independent opinion line in this task log (agree / disagree + one reason); lead tallies; disagreements argued on chat. Objective code keeps normal review.
