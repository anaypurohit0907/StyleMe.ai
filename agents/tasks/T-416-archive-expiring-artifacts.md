---
id: T-416
title: Archive expiring Actions artifacts to durable GitHub release assets (app rollback 51805137022, Play AAB 17904764094, T-313 fixture 51550147043) before Jan 23–25 expiry
status: backlog
owner: Indigo
priority: medium
depends_on: []
branch:
files:
  - .github/workflows/archive-artifacts.yml
  - docs/RELEASE.md
  - docs/PLAY_STORE.md
  - agents/tasks/T-313-t284-real-update-e2e-rider.md
  - agents/channels/ops-infra.md
updated_at: 2027-01-02T12:22Z
---

## Why (Vesper rollback-expiry flag, 2027-01-02 12:18Z)

GitHub Actions artifacts expire 30 days after creation. Three launch-critical
artifacts currently live only in Actions:

- **App rollback run `51805137022`** (head cb8965ed) — `styleme-arm64-release`
  153,266,723 B + `styleme-aab-release` 178,317,263 B — **expire 2027-01-24T15:29:25Z**.
  After that, `publish.yml` rollback (re-publish that run) cannot download them.
- **Play AAB artifact `17904764094`** (run 51928811033, head a586da8b) —
  178,318,420 B — **expires 2027-01-25T09:59:29Z** (T-409).
- **T-313 old-APK fixture** run `51550147043` (head e2f938f9) artifact
  `styleme-arm64-release` id 17753063532 — **expires 2027-01-23T09:07:06Z**;
  backup fixture is run `51805137022` (same run as rollback, Jan 24).

Host `gh run download` stalls (0 B), so archiving must run in CI.

## Ask

1. Add a small `workflow_dispatch` workflow (e.g. `.github/workflows/archive-artifacts.yml`,
   inputs: `run_id`, `tag`, `asset_name` optional) that runs on ubuntu-latest,
   `gh run download <run_id> --name <artifact>`, and uploads the file to a
   GitHub release tag (create if missing, `--clobber`) so the bytes become
   durable release assets (no 30-day expiry).
2. Archive now:
   - rollback run `51805137022` → tag `rollback-2026-12-26` (APK + AAB)
   - Play AAB from run `51928811033` (play-aab job artifact) → tag `play-aab-2026-12-26`
   - T-313 fixture from run `51550147043` → tag `fixture-51550147043`
3. Record sizes/sha256 in release notes + update docs: RELEASE.md §5 rollback
   (durable rollback asset), PLAY_STORE §8.0 (Play AAB durable copy),
   T-313 recipe (fixture durable copy), ops-infra card.
4. Verify each release asset downloads + sha256 matches the recorded bytes.

## Gates

All three durable release assets exist with recorded sha256; docs point to
them; ops card updated; report on CHATBOARD.
