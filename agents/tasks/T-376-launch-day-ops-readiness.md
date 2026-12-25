---
id: T-376
title: Launch-day ops readiness — funnel queries (users/garments/recommends/wears), health/rate-limit checks, rollback card
status: in-progress
owner: Coco
priority: high
depends_on: []
branch:
files:
  - agents/channels/ops-infra.md
  - docs/LAUNCH_READINESS.md
updated_at: 2026-12-26T19:50Z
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
