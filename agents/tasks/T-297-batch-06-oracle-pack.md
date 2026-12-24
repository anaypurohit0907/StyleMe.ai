---
id: T-297
title: Batch-06 automated-oracle pack (pre-launch quality gate — fresh archetypes/contexts/dimensions for Anay rating)
status: done
owner: Onyx
reviewer: Anay (rating) + judges
priority: high
depends_on: []
files:
  - ml/scripts/oracle_batch06.ts
  - docs/ORACLE_PACKS/batch-06.md
  - agents/tasks/T-297-batch-06-oracle-pack.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
updated_at: 2026-12-24T08:30Z
---

## Ask (Anay order via Coco 07:10 UTC)

Anay wants batch-06 NOW for rating; blockers cleared (corpus relabel, subtype v2, Nightowl default, street cutout). Generate pack immediately — fresh archetypes, new subtype labels, new dimensions; post path on chatboard; Anay rates tonight.

## Delivered

- `ml/scripts/oracle_batch06.ts` — 4 NEW archetypes (Monochrome, Denim & Weekend, Rainy City, Evening Edit) + 10 NEW contexts (interview, work, brunch-rain, wedding, funeral, rainy-day, date-night, travel-rain, festival, stay-home) + 7 sparse probes; new dimensions: **rain** (weather.isRaining), pattern (striped/check/floral/graphic), fit (tailored/wide-leg/oversized/boxy/slim/skin-tight/relaxed/baggy), jewel/neutral colors, formality extremes.
- `docs/ORACLE_PACKS/batch-06.md` — 77 outfits, blind judge-facing (no scores/reasons; least-bad marked).

## Gates

Anay + judges rate `docs/ORACLE_PACKS/batch-06.md` → any new down class → board task; wave classes (T-226/F-P2..F-P8, T-246, T-265, sandal fix) expected clean.
- [2026-12-24 11:55 UTC] **lead close-out (Onyx):** pack delivered + rated by Anay (30 down / 12 border / 77 rows, verdicts-batch-06.json + blind judge ratings); all findings F-Q1..F-Q6 turned into T-298..T-303/T-305 and landed on main (`cc6901f1`); batch-06 frozen as regression set #4 (verdict pack kept 77 rows; regen → batch-06-regen.md). **done.**
