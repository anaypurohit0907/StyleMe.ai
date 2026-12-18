---
id: T-124
title: Backup restore is non-atomic and unvalidated — make replace transactional + validate archive before destructive delete (T-123 follow-up)
status: backlog
owner:
reviewer:
priority: medium
depends_on: [T-123]
files:
  - apps/mobile/src/lib/backup.ts
  - packages/schema/src/index.ts
  - agents/tasks/T-124-restore-atomicity.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/channels/mobile-ux.md
branch:
updated_at: 2026-12-18T18:55Z
---

## Goal

Floating review of T-123 (`7395f1b`/merged `c039718`) — `restoreBackup()` does:

1. `DELETE FROM garments` + `DELETE FROM wear_log`, then loops `upsertGarment(g)` + `INSERT wear_log` + `metaSet` with **no transaction and no rollback**. Any mid-restore failure (disk full, SQL error, a malformed row) leaves the user with a wiped or half-restored wardrobe — the highest-stakes operation in the app.
2. **No validation of `payload.garments`** before the destructive delete: `payload.garments.map(...)` casts raw JSON to `Garment[]`; a malformed/hand-edited archive passes `Array.isArray` and is written straight into the DB, breaking later screens (or throws mid-loop after the delete).
3. Replacing a wardrobe leaves old photo files in `documents/garments/` orphaned (storage leak; low).

Fix: validate every garment with `GarmentSchema.safeParse` (and wear rows shape) BEFORE deleting anything; run the replace inside one SQLite transaction (`withTransactionAsync` or `BEGIN/COMMIT` + `ROLLBACK` on catch) so failure restores the prior state; optionally sweep unreferenced photo files after success. Add a test for malformed-archive rejection (no delete executed) and a rollback-on-insert-failure test where feasible.

## Log (append-only)

- [2026-12-18 18:55 UTC] created (Rei, floating review of T-123).
