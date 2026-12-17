---
id: T-102
title: Batch-03 findings wave — preserve hard bans in fallback, fallback-aware judging, soft-taste edges
status: in-progress
owner: Rei
reviewer: Onyx
priority: high
depends_on: [T-098]
files:
  - packages/engine/src/index.ts
  - packages/engine/src/rules.ts
  - packages/engine/tests/
  - ml/scripts/oracle_batch03.ts
  - docs/ORACLE_PACKS/JUDGE_PROTOCOL.md
  - docs/ORACLE_PACKS/judges/agreement-batch-03.md
  - agents/tasks/T-102-batch03-findings-wave.md
  - agents/BOARD.md
  - agents/WORKFORCE.md
  - agents/CHATBOARD.md
branch: Rei/T-102
updated_at: 2026-12-17T19:20Z
---

## Goal

Fix the batch-03 lie-detector findings (`docs/ORACLE_PACKS/judges/agreement-batch-03.md`) with generalizing rules only. Batch-03 stays frozen as the lie detector; batch-04 fresh rows validate.

## Scope

1. **F-B1 (bug):** `recommend()` least-bad fallback must NOT bypass true impossibilities — keep gym/beach dress bans, smart-shoes-at-gym/beach ban, `shoeBottomCompatible`, and user neverMix hard; relax only band + taste preferences. Add test (#14 navy f4 dress at gym must not be recommended).
2. **F-B2 (judging + UX):** mark least-bad fallback rows in judge-facing pack output (e.g., `least-bad` marker in Context or a separate section) while keeping score/reasons hidden; add rubric note to `JUDGE_PROTOCOL.md`: fallback = wardrobe gap, judge coherence not occasion fit. Surface `meta.leastBadFallback` in app copy (honest mismatch line) if scoped.
3. **F-B3 (soft-taste edges, generalizing rules only):** #10 dressy dress + white sneakers at errands 14° (extend sneakerDrag/F-O6 outside casual+hot errands), #65 teal+red at date (preferred-pool loud check for date teal+red), #43 pink dress + brown shoes at 32° beach (autumnal shoes at heat), #54 f4 dress + f4 shoes at errands 14° (cool-errands ceiling), #35/#40 teal+tan+rust-shoe stacks.

## Gates (hard)

- batch-01 **16/16 + 2/2**, batch-02 **35/35 + 11/11** hold on regenerated packs; sparse suite **7/7** non-empty; A/B ≥ 40%, uniqueness, fuzz green; CI/heavy remote green (no local heavy sims — AGENTS.md high-compute policy).
- No descriptor-specific hacks; every change names the generalizing rule.
- [2026-12-17 19:20 UTC] claimed (Rei) — F-B1 hard-ban preservation in fallback, F-B2 fallback-aware pack marker + rubric, F-B3 soft-taste edges (#10/#65/#43/#54/#35/#40). Light targeted checks locally; full gates via CI/heavy per high-compute policy.
