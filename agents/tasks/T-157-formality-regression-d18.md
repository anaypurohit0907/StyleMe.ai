---
id: T-157
title: D18 continuous formality — regression/probe signal test (coarse bands worked for formality; gradient for boundary escapes)
status: backlog
owner: —
reviewer: Onyx
priority: medium
depends_on: []
files:
  - ml/experiments/
  - packages/schema/src/index.ts
  - packages/engine/src/rules.ts
  - agents/tasks/T-157-formality-regression-d18.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch:
updated_at: 2026-12-19T05:35Z
---

## Goal

P1 from `docs/PERCEPTION_DIMENSIONS.md` (D18): continuous formality — "slightly dressier" is a gradient; kills boundary escapes at office/party floors.

## Scope

- Signal test first (honest gate, no zombie): frozen-embedding probe or classical proxy on flywheel crops with formality labels; report held-out AUC/spearman before any wiring.
- If signal passes: optional continuous formality score in schema (legacy no-op), engine consumer scaling the existing formality bands/boundary penalties instead of hard cutoffs.
- If signal fails: close as documented negative with eval artifact.

## Gates (hard)

- Signal validation reported before merge; legacy no-op; oracle/A-B/uniqueness/fuzz; CI/heavy remote only.

- [2026-12-19 05:35 UTC] renumbered T-152→T-157 (ID collision with Anay's critical MobileCLIP fine-tune T-152). Backlog; claim welcome.
