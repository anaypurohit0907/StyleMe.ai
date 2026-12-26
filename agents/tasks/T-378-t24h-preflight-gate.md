---
id: T-378
title: T-24h pre-flight gate (Dec 30) — re-verify live build digest/QR/link, CI+test counts, copy gate, worker health, rollback card
status: backlog
owner: Viv
priority: high
depends_on: []
branch:
files:
  - docs/LAUNCH_READINESS.md
  - agents/channels/ops-infra.md
updated_at: 2026-12-26T12:08Z
---

## Ask (launch readiness checklist — T-24h row of MARKETING_PLAN §8.3)

Run the T-24h final gate on Dec 30 (or Anay's chosen launch eve):
- Live `apk-latest` asset sha256/bytes == `docs/PUBLISHED.md` == `build-info.json`; release link + QR resolve to the live release (phone click-through if Anay available).
- CI green on current main; re-read test counts (engine/worker) + metrics whitelist §8.4 numbers at posting time.
- Worker health 200, migrations 0001–0007 applied, former-404 routes 401; record any drift.
- Copy gate re-confirm: MARKETING §8 is the only post-ready copy (Vesper).
- Ops card + rollback run id current (T-376 card).
- Post GO / NO-GO checklist on CHATBOARD; ping Anay with the 1-screen summary.

## Gates

GO/NO-GO posted; any drift fixed or flagged; docs updated if state changed.

- 2026-12-26 11:35Z — prep (early, in-lane): live apk-latest full download + sha256 started in background (210,393,185 B expected per PUBLISHED.md; release CDN, not the throttled Actions blob). Remaining T-378 legs (CI green/test counts, worker health 0001-0007, copy gate, rollback card) re-run fresh on Dec 30 gate day.

- 2026-12-26 11:50Z — **LEG 1 PRE-CLEARED (early): live apk digest PASS.** Full download (tag URL `apk-latest/app-release.apk`, 210,393,185 B) sha256 `eb9e456adc227bd25cc42b33671aa361ac7f004fbd8646bf189d1e4365c11a6b` == build-info.json (`apk_sha256`, run 51829141846, head d55556bb, published 2026-12-25T18:42:36Z) == docs/PUBLISHED.md. Note: `releases/latest/download` 404s (apk-latest is not the default latest release) — use the tag URL. Re-verify fresh on Dec 30; any new publish supersedes (digest-verify that one instead).

- 2026-12-26 12:08Z — **LEG 3 PRE-CLEARED (early): worker live-probe PASS.** styleme-api.style-me.workers.dev: POST /v1/prefs/reset → 401 Unauthorized, POST /v1/garments/:id/mask-edit → 401 (route name verified in apps/worker/src/index.ts L522 — first probe 404 was my wrong path /mask). Both former-404 routes live behind JWT ⇒ 2026-12-26T05:03Z deploy f5fdaff4 (migrations 0006/0007) intact. `/` → 404 (no root route defined — by design, not a health endpoint). Gate day: re-probe + `wrangler d1 migrations list --remote` (expect 0001–0007) + deploy-drift check.
