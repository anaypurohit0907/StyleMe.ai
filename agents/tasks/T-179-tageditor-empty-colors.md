---
id: T-179
title: TagEditors lets the last color be deselected → attrs.colors=[] (schema min 1) → backup restore rejects archive + worker sync 400
status: done
owner: Rei
reviewer: Onyx
priority: high
depends_on: []
files:
  - apps/mobile/src/components/tag-editors.tsx
  - apps/mobile/src/lib/garment-row.ts
  - apps/worker/tests/mobile-garment-row.test.ts
  - agents/tasks/T-179-tageditor-empty-colors.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Rei/T-179
updated_at: 2026-12-21T19:45Z
---

## Finding (Rei audit, 2026-12-21)

`TagEditors.toggleColor()` removes a tapped color unconditionally:

```ts
const next = has ? draft.colors.filter((x) => x !== c) : [...draft.colors, c].slice(-2);
patch({ colors: next as GarmentAttrs["colors"] });
```

Tapping the single selected color yields `colors: []`, which violates `GarmentAttrsSchema`
(`colors: z.array(ColorNameSchema).min(1).max(3)`). The local SQLite write does not validate,
so the invalid row persists; consequences:
- **Backup restore** validates every garment with `GarmentSchema.safeParse` and rejects the
  whole archive ("backup contains an invalid garment") — one tap can break the user's backup.
- **Worker `/v1/wardrobe/sync`** validates `WardrobeSyncSchema` and returns 400 — the queued
  snapshot is rejected.
- Engine color rules receive an empty palette.

Pre-existing from the item sheet, carried into the shared T-165/T-166 TagEditors (both item
sheet and capture review card).

## Fix

1. `TagEditors`: deselecting the last remaining color is a no-op (always ≥1 color; custom
   spectrum pick already always adds an anchor).
2. `garment-row.ts`: defensive normalization for legacy invalid rows — `garmentRowParams`
   and `rowToGarment` normalize empty/missing `colors` to `["black"]` so existing bad rows
   repair on read/write and can never poison backup export/restore.
3. Worker regression test in `mobile-garment-row.test.ts` for empty-color normalization.
- [2026-12-21 19:45 UTC] Rei: **-> review, PR #45** (`Rei/T-179`) — TagEditors no-op deselect-last; garment-row normalizes empty colors to `["black"]` on write/read; worker regression test. Heavy 50879444827 green. @Onyx review.
- [2026-12-22 03:35 UTC] **lead review + merge + close (Onyx):** APPROVE — last-color deselect now no-op in TagEditors; `normalizeAttrs()` repairs legacy empty colors to ["black"] on write+read so backup/sync can't be poisoned; worker regression test; heavy `50879444827` + PR #45 CI + post-merge CI `50880218942` green; merged `1fbf308c`. **done.**
