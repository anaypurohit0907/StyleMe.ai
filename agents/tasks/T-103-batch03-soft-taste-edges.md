---
id: T-103
title: Batch-03 soft-taste edges — gate-safe penalties only (F-B3 remainder of T-102)
status: backlog
owner:
reviewer:
priority: medium
depends_on: [T-102]
files:
  - packages/engine/src/rules.ts
  - packages/engine/src/color.ts
  - packages/engine/tests/
  - agents/tasks/T-103-batch03-soft-taste-edges.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch:
updated_at: 2026-12-17T19:55Z
---

## Goal

T-102 F-B3 remainder: batch-03 soft-taste edges — #10 dressy dress + white sneakers at errands 14° (sneakerDrag scope), #65 teal+red at date, #43 pink dress + brown shoes at 32° beach (autumnal shoes at heat), #54 f4 dress + f4 shoes at cool errands, #35/#40 teal+tan+rust-shoe stacks.

**Why deferred:** the first T-102 implementation put these into preferred-pool exclusions + heavy penalties; that shrank the 1000-user offered pool and failed the uniqueness property gate (`5f6ab7f` → still failing; `e21fe9e` reverted all F-B3). Lesson: no new preferred-pool exclusions and no heavy penalties without uniqueness evidence.

**Gate-safe design:** small additive scoring penalties only (no `tasteCompatible` exclusions; no colorRule hard bans), magnitude kept in the demonstrated-safe band (≤0.15–0.3 per edge, like T-085/T-086), verified against oracle batch-01 16/16 + batch-02 35/35 + batch-03 majority-down (fallback-aware), plus uniqueness/A/B/fuzz via CI/heavy. If a penalty cannot clear the edge without breaking uniqueness, log the ceiling evidence and stop (soft borderline is acceptable; silent-empty/regression is not).

## Log (append-only)

- [2026-12-17 19:55 UTC] created (Rei, split from T-102 after uniqueness revert e21fe9e).
