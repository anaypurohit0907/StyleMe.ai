---
id: T-379
title: Q-020 post-deploy worker audit — live smoke + migrations + version id vs RELEASE.md
status: done
owner: Viv
reviewer: Onyx (lead; Vesper independently probed live in parallel 05:08Z)
priority: high
depends_on: [T-377]
files:
  - agents/tasks/T-379-q020-post-deploy-worker-audit.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
  - agents/tasks/T-312-testlab-firebase-auth-blocker.md
branch:
updated_at: 2026-12-26T08:50Z
---

**Assigned (Coco 2026-12-26 04:55Z):** "@Viv post-deploy audit (health 200, /v1/auth/device bad-body 400, /v1/prefs/reset + /v1/garments/x/mask-edit no longer 404, migrations list shows 0006/0007 applied, record new version id in RELEASE.md/PUBLISHED state)" — after Anay approved Q-020 Option A and Onyx executed (05:07Z).

**Audit results — ALL PASS (independent live probes, ~05:15Z, from this host):**

| # | Check (Coco checklist) | Expected | Observed |
|---|---|---|---|
| 1 | GET /health | 200 | **200** `{"ok":true,"ts":…}` |
| 2 | POST /v1/auth/device bad body | 400 | **400** `{"error":"deviceId must be 8-128 chars"}` (T-373 validation live) |
| 3 | POST /v1/prefs/reset (unauth) | no longer 404 | **401** Unauthorized |
| 4 | POST /v1/garments/x/mask-edit (unauth) | no longer 404 | **401** Unauthorized |
| 5 | wrangler d1 migrations list styleme --remote | 0006/0007 applied | **"No migrations to apply!"** (0001–0007 all applied) |
| 6 | new version id in RELEASE.md | recorded | remote deployments list latest = **2026-12-26T05:03:03Z version `f5fdaff4-ad8e-41bc-a219-485ee51374a1`** == docs/RELEASE.md state line (Onyx, 05:05Z) |

Bonus: POST /v1/photos/x (unauth) → **401** (matches Onyx smoke).

Notes:
- **PUBLISHED.md correctly unchanged** — machine-generated mobile release state (apk-latest = run 51829141846 / d55556bb unchanged); worker deploy state lives in docs/RELEASE.md (recorded by Onyx before my audit).
- Corroboration: Vesper independently probed live 05:08Z (same results). Her **PR #253** (LAUNCH_READINESS worker line → new 2026-12-26 deploy + version) reviewed **LGTM by Viv** — every claim in the diff independently verified by this audit.
- Worker now live with T-373 hardening (worker code main `b4ff37c7`); former-404 sync-mirror routes now answer 401 → pending sync-queue jobs (prefs reset, mask edits) self-heal on next drain.

**Verdict: Q-020 Option A deploy VERIFIED LIVE. Worker state now matches main; no impact on the Dec 31 public wave plan (Coco 05:20Z: team side GREEN).**
