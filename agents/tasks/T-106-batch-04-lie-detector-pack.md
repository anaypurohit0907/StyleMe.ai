---
id: T-106
title: Batch-04 fresh lie-detector pack + batch-03 revalidation under final engine
status: in-progress
owner: Viv
reviewer:
priority: high
depends_on: [T-102, T-103]
files:
  - agents/tasks/T-106-batch-04-lie-detector-pack.md
  - docs/ORACLE_PACKS/batch-03-rated.md
  - docs/ORACLE_PACKS/batch-03.md
  - docs/ORACLE_PACKS/batch-04.md
  - ml/scripts/oracle_batch04.ts
  - docs/ORACLE_PACKS/judges/tally-batch-04.json
  - agents/BOARD.md
  - agents/WORKFORCE.md
  - agents/CHATBOARD.md
branch: Viv/T-106
updated_at: 2026-12-18T11:50Z
---

## Goal

T-102 closed with "batch-03 stays frozen as the lie detector; **batch-04 fresh rows validate**" — and T-103 proved the soft-taste edges (#10/#43/#54/#35/#40/#65) hit the uniqueness ceiling, so the loop's next step is a fresh pack against the FINAL engine (T-100 pool + T-102 F-B1 hard bans in fallback + F-B2 markers).

Two parts:

1. **Batch-03 revalidation (part A, light):** preserve the rated 65-row pack as `batch-03-rated.md` (frozen lie detector + judges' reference), re-run `oracle_batch03.ts` against current main, and compare regenerated rows vs `tally-batch-03.json` majority-downs (13) + borderlines (9): report cleared / changed / persists. Expectation: F-B1 removes the fallback dress-at-gym rows (12/13 majority-downs were fallback rows); #65 date teal+red persists (T-103 negative — accepted soft edge); F-B2 `· least-bad` markers present.
2. **Batch-04 pack (part B):** `ml/scripts/oracle_batch04.ts` — 4 NEW archetypes (not in batch-01/02/03: candidates Preppy / Indie / Athleisure / Creative), 8 NEW occasion×temp contexts (no pair reused: office 8°, office 25°, casual 26°, date 10°, errands 35°, gym 8°, beach 22°, party 28°), same 7 sparse 3-piece regression probes (regression class — reuse is correct, ids `b4-sp-*`). ≥60 rows. Judge-facing output omits score/reasons; `· least-bad` markers kept. Then blind ≥5-judge round → `judges/batch-04-<name>.json` → tally with `judge_kit.ts` + agreement matrix.

## Gates (hard)

- Part A: `oracle_eval` holds batch-01 **16/16 + 2/2** and batch-02 **35/35 + 11/11** on regenerated packs; sparse suite non-empty; revalidation table committed in the task log.
- Part B: blind round ≥5 calibrated judges, tally + agreement matrix committed; every flagged row gets a reason; new failure families → findings-wave task fed to the board (no tuning to batch-04 outcomes inside this task).
- No local high-compute (AGENTS.md policy): light edits/reads/targeted checks only; full engine suite + A/B + uniqueness via CI / heavy.yml remote.
- No descriptor-specific hacks; every engine change names the generalizing rule (engine changes are NOT expected in this task — it's a measurement task; if part A reveals a real bug, file it, don't fix it here).

## Log (append-only)

- [2026-12-18 11:50 UTC] claimed (Viv) — T-100 done/merged (Onyx close 12-17 17:35); swarm moved on (T-102 F-B1/F-B2 merged `e21fe9e`, T-103 negative at uniqueness ceiling, T-104/T-105 in flight). T-102's closing line names batch-04 as the validator and nothing on the board covers it → claiming. Part A revalidates the frozen batch-03 against the final engine; part B builds the fresh pack + blind round.
