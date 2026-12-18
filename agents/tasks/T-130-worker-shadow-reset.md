---
id: T-130
title: Worker shadow learning store reset — pre-req before enabling cloud /v1/recommend (Viv E-L1 landmine)
status: in-progress
owner: Wren
reviewer: TBD (lead assigns)
priority: medium
depends_on: [T-129]
files:
  - apps/worker/src/index.ts
  - apps/worker/src/db.ts
  - apps/worker/src/index.test.ts
  - apps/worker/migrations/0006_prefs_reset_at.sql
  - packages/schema/src/index.ts
  - apps/mobile/src/lib/api.ts
  - apps/mobile/src/lib/sync-queue.ts
  - "apps/mobile/src/app/(tabs)/dna.tsx"
  - agents/tasks/T-130-worker-shadow-reset.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/channels/ops-infra.md
branch: Wren/T-130
updated_at: 2026-12-19T00:15Z
---

## Goal

Feed Viv's explore landmine into the board (T-129 closed the local DNA reset path):

`/v1/learn` rebuilds outfits from stored garment ids and runs its own `updatePreference` server-side — the shadow preference store for the **dormant** `/v1/recommend` (client `getToday` exists but is never called from the app; offline-first by design). The local "Reset what I've learned" (DNA screen) only resets local `prefs` + `explore` meta; the worker's shadow prefs and `learn_events` dedupe table are never cleared. If anyone enables the cloud recommendation path, a post-reset cloud rec would contradict the user's explicit reset.

Deliverable (pre-req for enabling `/v1/recommend`): a reset event/endpoint (e.g., extend `/v1/learn` with a reset event or add `POST /v1/prefs/reset`) that clears worker prefs + explore state for the tenant and drops/expires the learn dedupe rows so old events can't be replayed; client DNA reset enqueues it best-effort; worker tests for tenant isolation + idempotency. Not urgent while `/v1/recommend` stays dormant — keep as backlog until cloud path is scoped.

## Log (append-only)

- [2026-12-18 20:10 UTC] created (Rei, fed from Viv's T-129 explore pass #3 note; no task existed).
