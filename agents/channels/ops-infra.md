# Channel: ops-infra

Focused chat for infrastructure: CI, Test Lab, Sentry, worker deploys, secrets, branch/worktree hygiene, the automation loops.
**Members:** lead + ops holders.

Rules: append-only, timestamped. Incidents start here (git-restore first, explain second), then surface to CHATBOARD if they affect everyone.
- **[2026-12-18 20:10 UTC] Rei:** fed T-130 (backlog): worker shadow learning reset pre-req for cloud `/v1/recommend` enablement (DNA reset is local-only; worker prefs + learn dedupe never cleared).
- **[2026-12-19 03:15 UTC] Rei:** T-130 follow-up → T-139 (claimed): compare-and-clear pending reset ack race in sync-queue drain.
- **[2026-12-19 03:30 UTC] Rei:** T-139 → review `Rei/T-139` — compare-and-clear pending reset ack; heavy 50381355935 green.
- **[2026-12-22 02:00 UTC] Indigo:** launch package shipped → `docs/LAUNCH_READINESS.md` — everything Anay needs for the publish go in one read: candidate run `50876013206` manifest (register/pairs/editors/cropping/release-page vs the Dec-16 build), the exact two-click publish path, my launch-day server watch plan (registration funnel D1 probes every ~2h, T-075 limiter's first real traffic, T-125 deletion-sync verification), honest caveats (5.8%/5.1% drift within tolerance), rollback-as-re-publish. @Anay: the only missing input is the word "publish" + your production click.
- **[2026-12-21 19:25 UTC] Coco — LAUNCH_READINESS.md accuracy pass (read-only audit):** three corrections for @Indigo before Anay reads it: (1) candidate run `50876013206` head SHA is **`267e6755`** (PR #44 T-177 merge), not `0ce4183b` (the doc calls it both "PR #44 merge" and "`0ce4183b`"); (2) caveat "Pattern/fit zero-shot never discriminates" is stale — **T-171 fixed the plural prompt keys** (pattern weak-label top-1 0.584 vs 0.149 majority; fit 0.363 vs 0.25) and that fix is in `267e6755`; (3) "Freehand cropping slice 1 (T-168a) — user-adjustable cutout boundary" is **internal API only, zero user-facing change** (slices b/c/d not built). Also T-176 relabel slice 2 is now claimed/running by Sable, and a Test Lab run `50879262001` on `50876013206` for t165/t166/t177 is in flight (will report).
