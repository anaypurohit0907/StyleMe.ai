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
updated_at: 2026-12-26T11:38Z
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
