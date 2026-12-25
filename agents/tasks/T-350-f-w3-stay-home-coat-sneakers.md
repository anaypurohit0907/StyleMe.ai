---
id: T-350
title: F-W3 stay-home 10° — tailored wool coat + outdoor leather sneakers indoors (rows 11,12,13; border 79,80,81)
status: backlog
owner:
priority: high
depends_on: [T-346]
branch:
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T14:25Z
---

## Finding (Anay F-W3, verdicts-batch-11.json)

stay-home 10° dropped scarves/bags (T-331 alias works) but still allows:
- rows 11-13: tailored tan wool coat + white leather sneakers indoors (all 3 City Minimal rows)
- borderline 79-81: relaxed cotton jacket + jeans/joggers + sneakers at 10°

## Ask

Extend stay-home/home-family overdress gate: no tailored wool coat, no leather sneakers indoors. Relaxed indoor layers (knit, hoodie, cotton jacket, joggers/jeans, house shoes/slippers/socks/canvas) OK. Check work-from-home 21° alias doesn't regress (batch-09-regen must stay identical).

## Gates

Tests rows 11/12/13 fail preferred → least-bad; relaxed indoor outfits clean; batch-09-regen byte-identical (WFH/ stay-home family unchanged for prior rows); CI+arm64; Vesper gate on copy.
