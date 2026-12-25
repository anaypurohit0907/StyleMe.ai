---
id: T-367
title: MOBILE.md + WORKER.md — app screens/data layer + API/D1 deep dives
status: done
owner: Marlow
pull: https://github.com/anaypurohit0907/StyleMe.ai/pull/240
priority: medium
depends_on: []
branch:
files:
  - docs/MOBILE.md
  - docs/WORKER.md
updated_at: 2026-12-25 18:35 UTC
---

## Ask (Anay order 18:05 UTC)

- `docs/MOBILE.md`: Expo Router route map (screens), local SQLite schema, state/data flow, vision pipeline invocation, engine usage, themes (Nightowl default + 5 others), onboarding, capture/confirm flow, gallery picker, color picker, occasion smart select, settings, backup/restore, update checker, narration layer, pairs-well-with strip, accessibility notes, build config (app.json, plugins, android workflow).
- `docs/WORKER.md`: Hono routes (auth, sync, etc. — verify from code), D1 schema + migrations list, JWT auth, wrangler config, R2 intentionally disabled (photos never stored), deploy flow (README §Deploy), Test Lab integration.
- Diagrams where useful (route map / ER diagram of D1 + SQLite tables).

## Gates

Verified against apps/mobile and apps/worker code; reviewed; CI PASS (docs-only).
- [2026-12-25 19:00 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #240 merged `706737bc` (docs-only; files verified: docs added only): **done.** T-368 verification pass covers link/drift audit.
