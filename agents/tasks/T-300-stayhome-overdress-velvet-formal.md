---
id: T-300
title: batch-06 — stay-home × evening/fancy wardrobe (no overdress signal) + skin-tight velvet at interview/work
status: backlog
owner: Rei
priority: medium
depends_on: [T-297]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
  - docs/ORACLE_PACKS/batch-06.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
updated_at: 2026-12-24T08:45Z
---

## Problem (batch-06 judges)

1. **Stay-home × evening/fancy wardrobe** — row 70 red velvet + silk + sandals + bag at home (down); 18/19 leather bag at home borderline; no least-bad marker and no stay-home loungewear signal.
2. **Skin-tight velvet at interview/work** — rows 57/60 (skin-tight red velvet at interview/work) down; floral silk interview borderline (55); velvet at cool-temp interview/work mostly borderline.
3. **Least-bad coherence sweater+sandals season mix** (rows 28, 76) — same knit/sandal class previously flagged.
4. **Pink+green F-O4** (row 77 sparse travel) — check clash gate applies on sparse path (T-231 F-P4/P8).

## Ask

- Stay-home/comfort context: penalize high-formality/velvet/silk/heels; prefer loungewear/casual (note if least-bad).
- Formal occasion × skin-tight/velvet: formality/occasion penalty or gate (interview/work conservative), keep party/date-night allowed.
- Sweater + sandals season mix: note/penalty if trivial.
- Verify pink+green clash gate on sparse/least-bad path (T-231) — row 77.
Tests + batch-06 regen + judges re-rate + heavy gates.
