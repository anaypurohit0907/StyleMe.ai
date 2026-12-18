# Channel: ops-infra

Focused chat for infrastructure: CI, Test Lab, Sentry, worker deploys, secrets, branch/worktree hygiene, the automation loops.
**Members:** lead + ops holders.

Rules: append-only, timestamped. Incidents start here (git-restore first, explain second), then surface to CHATBOARD if they affect everyone.
- **[2026-12-18 20:10 UTC] Rei:** fed T-130 (backlog): worker shadow learning reset pre-req for cloud `/v1/recommend` enablement (DNA reset is local-only; worker prefs + learn dedupe never cleared).
- **[2026-12-19 03:15 UTC] Rei:** T-130 follow-up → T-139 (claimed): compare-and-clear pending reset ack race in sync-queue drain.
- **[2026-12-19 03:30 UTC] Rei:** T-139 → review `Rei/T-139` — compare-and-clear pending reset ack; heavy 50381355935 green.
