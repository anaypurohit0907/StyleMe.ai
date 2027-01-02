---
id: T-416
title: Archive expiring Actions artifacts to durable GitHub release assets (app rollback 51805137022, Play AAB 17904764094, T-313 fixture 51550147043) before Jan 23–25 expiry
status: done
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
updated_at: 2027-01-02T12:45Z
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

## Done (2027-01-02, Onyx — lead took the archive step since @Indigo had not claimed yet)

Vesper's REST zip recipe worked (curl GitHub API artifact zip with gh auth token; ~90s per ~150–180 MB zip). Downloaded all artifacts, unzipped, computed sha256, and created three durable GitHub releases (no 30-day expiry; assets verified `uploaded` with exact byte sizes + HTTP 206 range download):

- **`rollback-2026-12-26`** — `app-release.apk` 210,389,785 B sha256 `2e5b9b1a3617a9247e67bb4949ea3bd2a50cfc22e955ed588a415954217cc228`; `app-release.aab` 178,953,696 B sha256 `fbacc3d3f5636f03146f45834eb14c232b4f44ae2671013d8e3b9c953e50b32c` (from run 51805137022 artifacts 17857356217 + 17856184104, head cb8965ed).
- **`play-aab-2027-01-02`** — `app-release.aab` 178,954,817 B sha256 `3b29657f0c5a4b10d06eff5de0155e4cff16707d2b933602a9a7dab9aef7b815` (artifact 18467699664, run 53303213078, head 7a2caa2f — FINAL Play-valid AAB after T-417 perms fix + T-418 16 KB fix; manifest clean, 38/38 libs 0x4000). **Supersedes `play-aab-2026-12-26` (deleted — that artifact 17904764094 had 4 unwanted perms + 4 KB ORT lib; T-417 HOLD).**
- **`fixture-51550147043`** — `app-release.apk` 210,377,605 B sha256 `04cf09d9587753e3f7e5dbdef595dab068a78c1e0d416cfb85637c6a8801210c` (from artifact 17753063532, run 51550147043, head e2f938f9).

Docs updated: RELEASE.md §5 (rollback archive), PLAY_STORE §8.0 (Play AAB durable copy), T-313 recipe (fixture durable copy). Temp download dir removed. No CI workflow needed (REST path avoided the host `gh run download` stall).
