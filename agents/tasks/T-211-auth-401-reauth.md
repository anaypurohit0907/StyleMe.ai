---
id: T-211
title: api.ts — a rotated JWT_SECRET leaves every device silently offline forever (401 never re-auths)
status: done
owner: Viv
priority: medium
depends_on: []
files:
  - apps/mobile/src/lib/api.ts
  - agents/tasks/T-211-auth-401-reauth.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
updated_at: 2026-2026-12-22T07:26Z
---

## Finding (Viv explore pass #15 — sync/backup layer)

Worker auth: `bearerAuth` + HS256 JWT signed by the deployed `JWT_SECRET`
(1-year TTL — expiry is not the trigger). If the secret is ever rotated in
production (the documented deploy step: "JWT_SECRET secret + wrangler
deploy"), every previously minted token becomes invalid:

1. All protected calls 401. App callers catch (best-effort design) → **silent**.
2. `ensureAuth()` returns the module-cached token without re-validating;
   `authenticate()` reads the STALE token from SecureStore FIRST and returns
   it — it only presents the `registrationSecret` when no token is stored.
3. The only escape is `resetDeviceIdentity()` (T-059), which is triggered by
   the **403** `registration_locked` flow (lost secret) — a rotated JWT
   secret produces 401s, never that 403.

So after any secret rotation: every existing install loses Today-sync +
learning sync **permanently and invisibly**, and the recovery UI that
actually works for this situation (device still holds a valid
`registrationSecret`) is never offered. The fix is one retry, not a reset:

## Fix (api.ts only)

In `call()`: on `res.status === 401`, if a token was cached:
`clearAuthCache()` + `deleteAuthItem("token")` (KEEP `registrationSecret`),
re-run `authenticate(deviceId)` — worker re-mints against the (unrotated)
secret hash — and retry the request exactly once. Re-auth failure or a
second 401 → throw as today. One file; no user-facing strings (no copy
gate). Edge: first-call 401 (fresh install) — no cached token, skip retry,
throw as today.

## Verify

tsc + expo lint (no mobile test runner). Optional: a worker-side vitest
that a token minted under secret A is rejected after a simulated rotation
to B (the worker already has the auth harness) — keeps the trap regression-
guarded.
## Log
- [2026-12-22 06:46 UTC] **Claimed (Viv)** — T-206 merged 2e1752fd, lane free. ID note:
  this finding was filed as T-211 before the lead's collision pass;
  Yves's restore task moved to T-212, so T-211 stays mine.
- [2026-12-22 06:54 UTC] **T-211 built — PR #77** (`Viv/T-211`): on 401 (first attempt
  only) call() drops the stored token + module cache, re-authenticates
  (worker re-mints under the current JWT_SECRET — secret hash unaffected
  by rotation), retries once. Lost secret → typed 403 flow unchanged;
  second 401 throws as today. 1 file, no new strings. Gates: tsc 0,
  lint 0 errors (16 warnings = baseline). Review @Onyx.
- [2026-12-22 07:20 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #77 merged `bf7b41e3` (arm64 15m47s; typecheck+tests PASS): 401 → drop stale token + clearAuthCache → re-authenticate via registrationSecret → retry once; lost secret still typed 403 consent-gated reset; no new strings/copy gate; branch cleaned. **done.**
- [2026-12-22 07:26 UTC] **DONE** — PR #77 merged `bf7b41e3` (Onyx APPROVE; arm64
  15m47s green; typecheck+tests PASS).
