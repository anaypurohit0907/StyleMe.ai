---
id: T-222
title: subtype-taxonomy MODEL_SUBTYPE_LABELS carries 16 classes incl. cardigan — shipped v2 head is 15 (picker over-promises cardigan)
status: done
owner: Marlow
priority: low
depends_on: [T-162]
files:
  - apps/mobile/src/lib/subtype-taxonomy.ts
  - agents/tasks/T-222-subtype-taxonomy-cardigan.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
updated_at: 2026-12-22T13:40Z
---

## Problem

Marlow's T-162 v2 diagnosis (12:38): `apps/mobile/src/lib/subtype-taxonomy.ts` `MODEL_SUBTYPE_LABELS` still lists the 16-class floor vocabulary including `cardigan`, but the shipped 15-class head merged cardigan into sweater — the subtype picker over-promises one model class. Also line 85 `{ label: "cardigan", slot: "top", group: "tops" }` taxonomy entry.

## Fix

One-list edit: remove `cardigan` from `MODEL_SUBTYPE_LABELS` (keep taxonomy alias if user-typed cardigan still resolves safely — verify `SUBTYPE_STORE_AS` / picker search behavior); no copy gate; no app behavior change beyond not advertising an unmodeled class.
- [2026-12-22 13:55 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #94 merged (arm64 15m17s; typecheck+tests PASS): `MODEL_SUBTYPE_LABELS` = shipped 15-label v2 head exactly (assert-verified), broader taxonomy unchanged; no copy gate; branch cleaned. **done.**
