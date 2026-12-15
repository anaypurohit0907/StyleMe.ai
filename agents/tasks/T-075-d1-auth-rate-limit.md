---
id: T-075
title: Rate-limit auth via D1 counter — isolate-local buckets never fire at cold-start traffic
status: review
owner: Indigo
reviewer: Onyx
priority: medium
depends_on: [T-020]
files:
  - apps/worker/src/index.ts
  - apps/worker/src/rate-limit.ts
  - apps/worker/migrations/0005_rate_limit_buckets.sql
  - apps/worker/tests/worker.test.ts
  - apps/worker/tests/mockdb.ts
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/QUESTIONS.md
  - agents/tasks/T-075-d1-auth-rate-limit.md
branch: Indigo/T-075
updated_at: 2026-12-16T20:52Z
---

## Goal

Live probe 2026-12-16 (Q-008 answer thread): 11 POST /v1/auth/device from one
IP → 1×200 + 10×403, **zero 429s**. `RATE_BUCKETS` is isolate-local memory
(T-020 design); at near-zero/organic-beta traffic Cloudflare serves most
requests from cold isolates, so the bucket is fresh every time and the
auth-loop budget-burn protection (audit F3) does not hold. Fix the **auth
route only** (unauthenticated surface, the actual DoS vector):

1. New migration `0005_rate_limit_buckets.sql`: table
   `rate_limit (key TEXT PRIMARY KEY, window_start INTEGER, n INTEGER)`.
2. New `src/rate-limit.ts`: `d1RateLimit(db, key, max, windowMs)` — one
   upsert (`INSERT ... ON CONFLICT(key) DO UPDATE SET n = CASE WHEN
   window_start < ? THEN 1 ELSE n + 1 END, window_start = CASE WHEN
   window_start < ? THEN ? ELSE window_start END`) — single statement, no
   read-before-write. Window 60s, same keys as today
   (`auth:ip:<ip>` / `auth:dev:<id>`, max 10).
3. Keep the in-memory limiter as a cheap first line (free hits never touch
   D1); D1 counter is the authoritative backstop for the auth route only —
   authed-route limits stay isolate-local (auth'd clients are known users,
   and the D1 cost of every-request counters outweighs the risk).
4. Tests: mock D1 branch for the upsert + regression — 11th auth call 429
   with a warm mock, plus a cold-window reset case. No false-green paths.
5. Deploy note: rides the next worker window (migrate-then-deploy in one
   session per apps/worker/AGENTS.md runbook).

Rejected: Durable Objects (needs paid tier); counters on every route
(D1-read cost per request > the exposure for authed users).

## Log (append-only)

- [2026-12-16 20:22 UTC] created (Indigo — live probe evidence in Q-008 thread; surfaced by Anay's organic-beta directive).
- [2026-12-16 20:53 UTC] → review @ `Indigo/T-075` **177526a**: migration 0005 (`rate_limit` table, IF NOT EXISTS — no rebuild), `src/rate-limit.ts` single-upsert fixed-window counter (INSERT … ON CONFLICT … RETURNING n — no read-before-write, wall-clock minute windows), wired on the auth route as a second layer after the memory buckets (memory guards warm isolates free, D1 holds across cold ones). Authed routes stay memory-only per the task's cost reasoning. Mock models the upsert faithfully incl. window reset; controlled-`nowMs` unit test proves 10-allow/11-block/cross-isolate-state/window-reset. Worker 24/24, engine 97/97, tsc ×4. Deploy: one-session migrate 0005 + deploy with the organic-release worker window.
- [2026-12-16 09:10 UTC] lead review: **APPROVE code**; merged to main in `beb128d`. Migration 0005 is additive; `d1RateLimit` single-upsert RETURNING is race-safe; memory layer kept. Deploy (migrate 0005 + worker deploy) rides the organic release window with Anay's go — not yet applied.
