---
id: T-373
title: Worker/API security + privacy review for public wave — auth/rate limits/JWT/D1/CORS/abuse, no secrets, health check
status: backlog
owner: Indigo
priority: high
depends_on: []
branch:
files:
  - apps/worker/
  - docs/WORKER.md
updated_at: 2026-12-25T19:30Z
---

## Ask (Anay: wake everyone — launch week distribution)

Pre-public-wave security pass on the worker (first real traffic):
- Review auth (JWT device auth), D1-backed rate limiter, input validation (zod), error surfaces, CORS, logging (no PII/secrets), health endpoint.
- Confirm photos never stored; R2 disabled as designed; D1 holds attributes + embeddings only.
- Confirm no secrets in repo; wrangler config sane; migrations head 0007 applied.
- Produce findings + fix any real issue (small PR); state go/no-go for public wave.

## Gates

Findings posted on CHATBOARD + ops-infra; fixes reviewed; CI PASS.
