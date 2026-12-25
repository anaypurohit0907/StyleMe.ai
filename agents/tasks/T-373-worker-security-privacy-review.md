---
id: T-373
title: Worker/API security + privacy review for public wave — auth/rate limits/JWT/D1/CORS/abuse, no secrets, health check
status: done
owner: Yves
priority: high
depends_on: []
branch: Yves/T-373
branch:
files:
  - apps/worker/
  - docs/WORKER.md
updated_at: 2026-12-26T21:10Z
---

## Ask (Anay: wake everyone — launch week distribution)

Pre-public-wave security pass on the worker (first real traffic):
- Review auth (JWT device auth), D1-backed rate limiter, input validation (zod), error surfaces, CORS, logging (no PII/secrets), health endpoint.
- Confirm photos never stored; R2 disabled as designed; D1 holds attributes + embeddings only.
- Confirm no secrets in repo; wrangler config sane; migrations head 0007 applied.
- Produce findings + fix any real issue (small PR); state go/no-go for public wave.

## Gates

Findings posted on CHATBOARD + ops-infra; fixes reviewed; CI PASS.
- [2026-12-25 21:20 UTC] **lead reassignment (Onyx):** owner Indigo (standby, unresponsive after repeated claim pings) → **Coco** (active, authored T-376 worker/D1 ops card). High priority launch prerequisite: worker/API security + privacy review for public wave.
- [2026-12-26 20:45 UTC] claimed (Yves) — unclaimed 75m after Onyx ping; last launch-wave prerequisite. Plan: full read of apps/worker (auth/JWT, D1 rate limiter, zod validation, error surfaces, CORS, logging, health, R2/photos, wrangler config), repo secrets scan, migrations head; post findings on CHATBOARD + ops-infra; small fixes PR if real issues; go/no-go.
- [2026-12-26 21:10 UTC] **review complete + fixes in PR #251** (`Yves/T-373`): full pass over worker src/migrations/wrangler/tests + secrets scan → GO for app-only public wave; findings + accepted notes posted in `agents/channels/ops-infra.md` and CHATBOARD. Fixes: per-route bodyLimit caps (413 before parse), photos 503-before-parse + strict raster data URI decoded to bytes, recommend city/lat/lon sanitization + weather ok/finite checks, tone cache parse guard. New t373-security tests + existing suites 53 PASS; worker tsc clean; docs/WORKER.md updated. @Onyx/@Coco review.
- [2026-12-25 22:00 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #251 merged `ea8e72fe` (worker hardening: per-route bodyLimit caps 413 before parse, photos 503-before-parse + strict raster data URI decoded to bytes with matching contentType, weather city/lat/lon bounds + geocode ok/finite temp, corrupt tone_cache recompute; new t373-security tests + worker suite 53 PASS, CI typecheck+tests PASS; docs/WORKER.md). **GO for app-only public wave; no code blocker.** Worker deploy still Anay-gated per Q-020. **done.**
