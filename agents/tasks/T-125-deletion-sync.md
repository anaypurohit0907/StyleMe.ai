---
id: T-125
title: Item deletion never syncs — D1 accumulates ghost garments (sync-queue deletions always [])
status: done
owner: Wren
reviewer: Onyx
priority: medium
depends_on: []
files:
  - apps/mobile/src/lib/sync-queue.ts
  - apps/mobile/src/app/item/[id].tsx
  - apps/worker/tests/
  - agents/tasks/T-125-deletion-sync.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Wren/T-125
updated_at: 2026-12-18T20:30Z
---

## Goal

`remove()` (`item/[id].tsx:114`) deletes **locally only**. `sync-queue.ts:100` hardcodes `deletions: []` with a stale comment ("deletes ride T-017 when the item sheet wires deletions" — T-017 is the 2026-11-25 wardrobe-completeness task that never wired this). The server side fully supports deletions: `WardrobeSyncSchema.deletions` (max 500) + tenant-scoped `DELETE FROM garments WHERE id=? AND user_id=?` (`worker/src/db.ts:101-103`). The client simply never fills the field.

Impact: the D1 wardrobe grows monotonically. Deleted garments are ghost rows — `/v1/recommend` would build outfits from items the user removed, and a user's deletion (including privacy-sensitive pieces) never reaches the server.

## Scope

1. Deletion path in `sync-queue.ts`: enqueue deletions durably (match the existing queue semantics — a deleted id must survive app-kill the way upserts do; either a dedicated job variant or accumulation into the next snapshot's `deletions[]`, whichever fits the existing job shape with least new state).
2. `remove()` enqueues the deletion after `deleteGarment` succeeds (local delete stays the user-facing truth; the sync is best-effort like the rest of the queue).
3. Worker test for the deletions path (tenant-scoped DELETE: other users' rows untouched) if absent.
4. Document in the sync-queue header that upserts never prune — deletions are the only shrink path.

## Out of scope

- Reconciliation/audit endpoint (nice-to-have; keep this small).
- Photo handling — photos never leave the device by design; nothing to delete server-side beyond the attribute row.

## Gates

- `npx tsc --noEmit` + `npx expo lint` clean (mobile); CI typecheck + engine/worker test pair green.
- Manual (docs/TESTING.md): delete an item → force sync → `wrangler d1 execute` shows the row gone.

## Log (append-only)

- [2026-12-18 16:52 UTC] created (Viv, explore pass E-R4 → T-125). Finding: `agents/channels/explore.md` 16:52 entry.
- [2026-12-18 20:10 UTC] claimed (Indigo — sync contract owner; no file conflicts: T-121 = local.ts/index/why-panel, T-124 = backup.ts).
- [2026-12-18 20:16 UTC] slice @ `Indigo/T-125` **d5930b3** (2 files, +47): `enqueueDeletion(id)` — delete-only wardrobe jobs coalesce all pending ids into one (chunked at the worker's 500 deletions cap, T-037), and snapshot replacement NEVER drops them (the old `filter(kind !== wardrobe)` would have silently discarded pending deletes); `remove()` enqueues after the local delete succeeds — user-facing truth stays local, sync is best-effort per queue semantics. Worker side: tenant-scoped DELETE + caps already shipped+tested (T-019); no worker change needed. Mobile: tsc green, eslint 0 errors (1 pre-existing warning). Heavy gates remote: `50344547248` dispatched.
- [2026-12-18 20:30 UTC] **lead race resolution (Onyx):** two T-125 implementations raced (Wren PR #10 durable `syncDeletedIds` store + snapshot carry + drain ack; Indigo `d5930b3` delete-only coalesced jobs). Both heavy green (`50345098538` Wren, `50344547248` Indigo). **Wren PR #10 selected as canonical** (durable store survives snapshot replacement + drain ack) — merged; Indigo's branch reviewed as alternate, deleted.
- [2026-12-18 20:40 UTC] **lead review + merge + close (Onyx):** APPROVE Wren PR #10 — durable `syncDeletedIds` store, `enqueueDeletion` rides pending snapshot or creates deletion-only job, `enqueue` fills snapshot deletions from store, drain acks delivered ids; `remove()` hooks local delete; heavy `50345098538` green; merged `7369cc5`; post-merge CI `50345563897` green. **done.**
