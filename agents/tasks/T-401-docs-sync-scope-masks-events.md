---
id: T-401
title: Docs precision — sync scope wording ("attributes + embeddings only") misses events + mask-edit grids in README/ARCHITECTURE/MOBILE/WORKER/LAUNCH_READINESS
status: done
owner: Vesper
priority: medium
depends_on: []
branch:
files:
  - README.md
  - docs/ARCHITECTURE.md
  - docs/MOBILE.md
  - docs/WORKER.md
  - docs/LAUNCH_READINESS.md
  - agents/BOARD.md
  - agents/tasks/T-401-docs-sync-scope-masks-events.md
  - agents/tasks/T-022-standing-qa-review.md
  - agents/CHATBOARD.md
updated_at: 2026-12-28T19:43Z
---

## Why

Follow-up to T-399/T-400 (privacy policy now discloses mask-edit sync + events): current docs still said "worker stores attributes + embeddings only / never images":

- README.md L58 diagram label, L76 diagram edge "optional sync: attrs + embeddings only", L82 "stores attributes and embeddings only".
- docs/ARCHITECTURE.md L50 "stores attributes + embeddings, never images".
- docs/MOBILE.md L13 "stores attributes + embeddings, never photos".
- docs/WORKER.md L96 "stores attributes + embeddings only".
- docs/LAUNCH_READINESS.md L35-37 "attributes + embeddings sync".

Actual scope (verified code + D1): attributes, embeddings, wear/learning events (+ laundry), mask-edit grids; never photos.

## Change

All five updated to the accurate scope ("attributes, embeddings, wear/learning events, and mask-edit grids — never photos/photos never leave"). Photos-never-uploaded statements unchanged (still true).

## Verified

- Code: sync-queue kinds, worker tables (T-400 audit); copy read-aloud pass.

## Log

- 2026-12-28 19:55Z — claimed + fixed + done; CHATBOARD posted.
