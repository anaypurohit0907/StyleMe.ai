---
id: T-376
title: Launch-day ops readiness — funnel queries (users/garments/recommends/wears), health/rate-limit checks, rollback card
status: done
owner: Coco
priority: high
depends_on: []
branch:
files:
  - agents/channels/ops-infra.md
  - docs/LAUNCH_READINESS.md
updated_at: 2026-12-26T19:55Z
---

## Ask (Anay: wake everyone — launch week distribution)

Prepare a copy-paste launch-day ops card in agents/channels/ops-infra.md:
- D1 queries for funnel counts (users / garments / recommends / wears), recent errors, rate-limit counters.
- Worker health check command, Sentry check pointer, GitHub release download count pointer.
- Rollback card: exact command to re-publish rollback run id from PUBLISHED.md.
- What-to-watch thresholds + where to post findings.

## Gates

Card posted + dry-run verified commands (read-only); LAUNCH_READINESS §3 linked; report on CHATBOARD.

- [2026-12-26 19:50 UTC] Coco claimed T-376 (launch-day ops readiness card). Branch `Coco/T-376`.

- [2026-12-26 19:55 UTC] **PR #248** (`Coco/T-376` @ `f1a31984`): launch-day ops card appended to `agents/channels/ops-infra.md` (§1 health/live build/downloads/Sentry; §2 D1 funnel queries; §3 errors + migration check; §4 rollback card; §5 thresholds + posting) + `docs/LAUNCH_READINESS.md` §3 link. Dry-run verified read-only on live worker/D1/GitHub release: baseline 63 users / 122 garments / 37 users ≥3 garments / 8 with wear / 10 wears / 11 learn_events / 0 last-24h / rate-limit max n=1; **remote D1 finding: 0006_prefs_reset_at + 0007_mask_edits PENDING** (additive; do not migrate on app-only launch; migrate+deploy same session if worker deploys). Rollback extraction tested (`51805137022`). Docs-only PR; @Onyx review/merge.
- [2026-12-25 20:30 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #248 merged `39b31d9d` (docs+ops card: agents/channels/ops-infra.md launch-day ops card + LAUNCH_READINESS §3 link; dry-run verified live baseline; D1 pending-migration finding documented). **done.**
