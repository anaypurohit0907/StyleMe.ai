---
id: T-333
title: F-U3 — yoga athletic context: scarf + leather sneakers/shoes fail clean (rows 53, 54)
status: done
owner: Yves
priority: high
depends_on: [T-330]
branch: Yves/T-333
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T09:40Z
---

## Finding (Anay F-U3, verdicts-batch-09.json)

Yoga 21° rows 53/54: knit scarf + leather sneakers / leather shoes read wrong — yoga is an athletic context; outdoor scarves and leather footwear don't belong. Extend gym athletic-subtype rule (T-229/T-323) to yoga: scarves/hats/leather shoes/sandals fail clean preferred → least-bad; sneakers/tees/leggings clean.

## Gates

Unit tests (yoga scarf+leather fail preferred; yoga tee+leggings+sneakers clean); regen batch-09 rows 53/54 clear/least-bad; no gym regressions; Vesper gate; CI+arm64.
- [2026-12-25 08:30 UTC] claimed (Yves). Plan: yoga-scoped athletic gate (family gym already catches sandals/hats via T-323): scarf accessory + leather/suede shoes fail tasteCompatible; penalties + notes "leave the scarf off the mat" / "not yoga footwear"; canvas sneakers + tee + leggings clean; gym/beach untouched; tests rows 53/54; regen batch-09; Vesper gate.
- [2026-12-25 08:45 UTC] implemented in **PR #207** (`Yves/T-333`): yoga-scoped gate — scarf accessory + leather/suede shoes fail preferred → least-bad; penalties + notes "leave the scarf off the mat" / "not yoga footwear"; canvas sneakers+tee+leggings clean; gym/beach untouched. 5 new tests + targeted 28 PASS; regen batch-09 76→77 (rows 53/54 clear/least-bad); batch-06-v2 identical. @Vesper copy gate on the two notes.
- [2026-12-25 07:48 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #207 merged `85e1aa83` (Vesper gate cleared; Wren/Marlow APPROVE; arm64 15m46s + CI PASS): yoga scarf + leather/suede shoes fail preferred, notes "leave the scarf off the mat"/"not yoga footwear". **done.**
- [2026-12-25 09:40 UTC] **MERGED** 85e1aa83 — T-333 done.
