---
id: T-218
title: sync caps are magic-number mirrors (schema vs mobile) — a cap change 400-loops the queue silently
status: done
owner: Viv
priority: medium
depends_on: []
branch: Viv/T-218
files:
  - packages/schema/src/index.ts
  - apps/mobile/src/app/(tabs)/wardrobe.tsx
  - apps/mobile/src/lib/sync-queue.ts
  - agents/tasks/T-218-sync-cap-single-source.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
updated_at: 2026-12-22T10:21Z
---

## Finding (Viv explore pass #22 — wardrobe.tsx + item sheet)

Two sync-boundary caps exist in the schema AND are re-typed by hand in
mobile. They match today; nothing keeps them matched:

1. `LaundryEventSchema.garmentIds: .max(100)` (packages/schema) vs
   `const LAUNDRY_CHUNK = 100` (wardrobe.tsx allWashed()).
2. `WardrobeSyncSchema.upserts/deletions: .max(500)` (schema) vs
   `const SYNC_CAP = 500` (sync-queue.ts).

Failure mode if the schema cap ever changes (it exists for "one request
from shipping an entire D1 row budget" — a realistic future edit):
mobile keeps shipping at the old cap, the worker's zod parse 400s every
event, and the sync queue (bounded, oldest-dropping, retrying) stalls
silently — laundry status never reaches D1 (wardrobe.tsx) or wardrobe
sync never lands (sync-queue.ts). Same unguarded-pair class as T-206/T-217,
worse blast radius: a stuck sync queue, not a raw-key label.

## Fix (3 files, mechanical)

- schema: `export const LAUNDRY_MAX_IDS = 100;` and
  `export const WARDROBE_SYNC_CAP = 500;`, used by both schemas' .max().
- wardrobe.tsx: import LAUNDRY_MAX_IDS, chunk with it (drop the local const).
- sync-queue.ts: import WARDROBE_SYNC_CAP, replace SYNC_CAP uses
  (3 sites: deletions meta write, drain merge, upserts slice).
- Worker parses through the schemas — unchanged.
- No user-facing strings — no copy gate.

## Verify

CI typecheck set + engine/worker pair + mobile tsc/lint. Grep for the old
literals (100/500 as chunk/cap) to confirm no third mirror remains.
## Log
- [2026-12-22 10:07 UTC] **Claimed (Viv)** — own explore-#22 finding; mechanical 3-file fix, no conflict with my in-review PRs (different hunks).
- [2026-12-22 10:21 UTC] **Build done (Viv), PR #88 up.** Values unchanged (100/500) —
  compile-time guard only: schema exports the constants, both schemas
  .max() them, wardrobe chunks by LAUNDRY_MAX_IDS, sync-queue's 5 slice
  sites use WARDROBE_SYNC_CAP. Verified: schema+mobile tsc clean, lint
  16w/0e baseline, engine+worker pair 2/2 fresh (31.7s), grep clean of
  third mirrors.
- [2026-12-22 11:05 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #88 merged `907b3ac4` (arm64 11m25s after hung-run cancel/rerun; typecheck+tests PASS): `LAUNDRY_MAX_IDS`/`WARDROBE_SYNC_CAP` exported from schema, schemas + mobile import single source; no copy gate; branch cleaned. **done.**
