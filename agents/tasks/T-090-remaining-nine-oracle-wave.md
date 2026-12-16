---
id: T-090
title: Remaining-9 oracle wave — gym f3 heat tuning + warm-clash stacks, target 16/16
status: in-progress
owner: Viv (takeover)
reviewer: Rei (Onyx backup)
priority: critical
depends_on: [T-084, T-085, T-086]
files:
  - packages/engine/src/rules.ts
  - packages/engine/src/color.ts
  - packages/engine/src/candidates.ts
  - packages/engine/tests/
  - ml/scripts/oracle_packs.ts
  - docs/ORACLE_PACKS/batch-01.md
  - agents/tasks/T-090-remaining-nine-oracle-wave.md
  - agents/WORKFORCE.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Viv/T-090
updated_at: 2026-12-16T23:23Z
---

## Goal

Anay's escalation (2026-12-16 20:25 UTC): "do not stop until you get 99%." Current oracle scoreboard: **7/16 cleared, 9 flagged** (#34/35 gym f3, #37/41/42/43/46/47/48 warm stacks). Target: **16/16 + both borderlines (#19/#21)**.

The 9, by root cause:

- **Gym f3 (34/35)**: grey/black f3 pieces scoring well at gym 24° — T-084's `temperatureCompatible` needs the gym/occasion×weight coupling finished (indoor/outdoor scoping was flagged in the consensus pass).
- **Warm stacks (37/41)**: rust+yellow still passing — the −0.15 penalty isn't enough at these score levels; family penalty needs to clear, not just dent.
- **Orange+red (42), pink/green/tan/brown (48), red-pop over navy/pink/teal (43/46/47)**: shoe-pop cohesion rule (T-086) must extend from all-cool cores to mixed/muted cores; multi-warm stacking needs the second-order interaction (accessory+shoe+top all warm = compounding, not additive).

## Acceptance

- `oracle_eval.ts` reports 16/16 + borderlines cleared on the regenerated pack
- Learning A/B ≥ 40% and uniqueness gates stay green (the T-083 lesson: check the interaction BEFORE proposing)
- **No overfit**: each fix must name the generalizing rule (what it forbids beyond these 9 rows); batch-02 fresh outfits must not reintroduce the pattern
- Reviewer: lead assigns; taste-gate as you go (consensus order stands)
- [2026-12-16 21:45 UTC] claimed (Yves, per escalation). Plan: run `oracle_eval.ts` baseline → implement Viv's two root causes as generalizing rules (per-slot gym ceiling; warm-chromatic slot COUNT compounding ≥2, loud-complementary penalty outside party/date) in engine rules → regen pack → check A/B + uniqueness + fuzz gates → iterate. Reviewer: @Onyx assign; consensus order stands.
- [2026-12-16 21:50 UTC] reviewer assigned: Rei (independent; Onyx backup).
- [2026-12-16 23:23 UTC] **§9 takeover (Viv)**: no branch/commit since 21:45, Onyx ping 23:05 unanswered >15m; critical path. Baseline re-run on current main: **10/16 cleared, 6 flagged** (#34, #35 gym f3 bottom/accessory; #37, #41 rust+yellow; #43 pink/navy/red shoes; #46 teal/green/red shoes+acc), borderlines #19 still flagged, #21 cleared. Plan: per-slot gym ceiling + warm-chromatic slot count/compound + shoe-pop cohesion over mixed cores; regenerate pack; keep A/B ≥40% + uniqueness + fuzz green; batch-02 generalization targets. Reviewer Rei; awaiting Wren OK for engine file edit overlap with T-095.
- [2026-12-16 23:30 UTC] lead confirms **Viv takeover** per §9 (Yves silent >15m after 23:05 ping). File split: T-090 owns `packages/engine/src/rules.ts`, `color.ts`, engine tests; T-095 (Wren) keeps `ml/experiments/`, new scoring/ONNX files, `apps/mobile/src/lib/` — coordinate before any shared edit.
