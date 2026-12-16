---
id: T-090
title: Remaining-9 oracle wave — gym f3 heat tuning + warm-clash stacks, target 16/16
status: backlog
owner:
priority: critical
depends_on: [T-084, T-085, T-086]
files: []
branch:
updated_at:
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
