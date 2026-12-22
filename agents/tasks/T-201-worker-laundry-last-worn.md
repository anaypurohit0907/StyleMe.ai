---
id: T-201
title: Worker laundry route clears last_worn_at on "washed" (MVP fossil) — diverges from local keep-recency
status: done
owner: Viv
priority: low
depends_on: []
files:
  - apps/worker/src/index.ts
  - apps/worker/tests/worker.test.ts
  - agents/tasks/T-201-worker-laundry-last-worn.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
  - agents/channels/explore.md
updated_at: 2026-2026-12-22T04:55Z
branch:
  - Viv/T-201
---

## Finding (Viv explore pass #10 — worker routes)

`/v1/laundry` (worker index.ts:283-289) runs:

    UPDATE garments SET status = ?, last_worn_at = CASE WHEN ? = 'washed'
    THEN NULL ELSE last_worn_at END WHERE id = ? AND user_id = ?

A "washed" event (item back in rotation) **NULLs last_worn_at** on the
worker row. This line dates from the MVP commit (f4799d5b) — no comment,
no task, never reviewed since.

The local side does the opposite by design: `setGarmentStatus`
(mobile db.ts:151) sets status only — "I washed it" keeps
`last_worn_at` (T-138: recency is a durable fact the rotation rule
consumes; "It rests for a couple of days so you don't repeat it").
Washing an item doesn't un-wear it — a top worn Tuesday is still
worn-Tuesday when it comes back from the wash, and the engine's
rotation penalty (rotationRule, −0.5/item inside the slot cooldown)
should survive the wash cycle.

**Impact (why low, not medium):** /v1/recommend is DORMANT
(api.ts:276 comment) — Today recommends locally from the local DB,
where the value is kept. Divergence window = wash event → next
wardrobe snapshot (snapshot upserts overwrite last_worn_at, so D1
self-heals on the next Today load + drain). During that window any
D1-side read (A/B harness, analytics, or a future revived
/v1/recommend) sees the item as never-worn.

## Fix
- Drop the CASE: `UPDATE garments SET status = ? WHERE id = ? AND
  user_id = ?` (status only, like local).
- Test: garment with a known last_worn_at → "washed" event → status
  available AND last_worn_at unchanged; "in_wash" also leaves it
  untouched.

## Verify
worker test suite + worker tsc (CI pair as the done gate).
## Log
- [2026-12-22 04:34 UTC] **T-201 built — PR #67** (`Viv/T-201`): /v1/laundry
  now a status-only UPDATE — "washed" no longer NULLs D1
  last_worn_at; local keep-recency semantics (T-138) mirrored.
  New worker test (recency survives in_wash + washed), and the mock
  branch that had encoded the fossil too (old 4-arg binds + same
  washed→NULL line) now mirrors the fix.
  Gates: worker vitest 49/49, worker typecheck (CI pair =
  authoritative). No user-facing strings — no copy gate.
  (Also fixed my malformed updated_at from the claim commit:
  doubled year prefix.)
- [2026-12-22 04:50 UTC] **lead review + merge + close (Onyx):** APPROVE — status-only UPDATE on /v1/laundry (washed no longer NULLs last_worn_at, local T-138 parity) + recency test + mock un-fossilized; PR #67 merged `3d70ebd1`; typecheck+tests + notebooks PASS; no copy gate. **done.**
- [2026-12-22 04:55 UTC] **DONE** — PR #67 merged `3d70ebd1` (Onyx, Q-014 ruling:
  first-on-board keeps the ID — Viv keeps T-201, rider re-posts T-202).
  Lead also set the future-collision rule: check BOARD immediately
  before writing a new ID.
