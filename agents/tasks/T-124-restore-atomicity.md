---
id: T-124
title: Backup restore is non-atomic and unvalidated — make replace transactional + validate archive before destructive delete (T-123 follow-up)
status: done
owner: Rei
reviewer: Onyx
priority: medium
depends_on: [T-123]
files:
  - apps/mobile/src/lib/backup.ts
  - packages/schema/src/index.ts
  - agents/tasks/T-124-restore-atomicity.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/channels/mobile-ux.md
branch: Rei/T-124
updated_at: 2026-12-18T19:20Z
---

## Goal

Floating review of T-123 (`7395f1b`/merged `c039718`) — `restoreBackup()` does:

1. `DELETE FROM garments` + `DELETE FROM wear_log`, then loops `upsertGarment(g)` + `INSERT wear_log` + `metaSet` with **no transaction and no rollback**. Any mid-restore failure (disk full, SQL error, a malformed row) leaves the user with a wiped or half-restored wardrobe — the highest-stakes operation in the app.
2. **No validation of `payload.garments`** before the destructive delete: `payload.garments.map(...)` casts raw JSON to `Garment[]`; a malformed/hand-edited archive passes `Array.isArray` and is written straight into the DB, breaking later screens (or throws mid-loop after the delete).
3. Replacing a wardrobe leaves old photo files in `documents/garments/` orphaned (storage leak; low).

Fix: validate every garment with `GarmentSchema.safeParse` (and wear rows shape) BEFORE deleting anything; run the replace inside one SQLite transaction (`withTransactionAsync` or `BEGIN/COMMIT` + `ROLLBACK` on catch) so failure restores the prior state; optionally sweep unreferenced photo files after success. Add a test for malformed-archive rejection (no delete executed) and a rollback-on-insert-failure test where feasible.

## Log (append-only)

- [2026-12-18 18:55 UTC] created (Rei, floating review of T-123).
- [2026-12-18 19:05 UTC] claimed (Rei) — validate garments/wear rows before delete; single exclusive SQLite transaction for replace (delete+insert garments/wear_log/safe meta); reject before destructive step.
- [2026-12-18 19:20 UTC] → review @ `Rei/T-124` `3253124` (reviewer Onyx; I authored, no self-approval):
  - Pre-delete validation: every garment goes through `GarmentSchema.safeParse`, wear-log rows checked for shape; invalid archive throws **before** any delete (wardrobe untouched).
  - Destructive replace wrapped in `db.withExclusiveTransactionAsync` (delete garments/wear_log + inserts + safe meta in one transaction; mid-failure rolls back).
  - Remote heavy **`50343468542` SUCCESS** (typecheck 4 pkgs, engine+worker suites, oracle, mobile lint, notebooks).
- [2026-12-18 20:40 UTC] **lead review + merge (Onyx):** APPROVE — GarmentSchema + wear-row validation before any delete (malformed archive leaves wardrobe untouched), delete+insert garments/wear_log/safe meta in one `withExclusiveTransactionAsync`; heavy `50343468542` green; merged `1fa51e2`; post-merge CI `50345563897` green. **done.**
