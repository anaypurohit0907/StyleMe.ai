---
id: T-395
title: Retire/relabel aab-latest publish step — sideload AAB under a Play-sounding release name
status: backlog
owner: Viv
priority: high
depends_on: []
branch:
files:
  - .github/workflows/publish.yml
  - docs/RELEASE.md
  - agents/BOARD.md
  - agents/tasks/T-395-retire-aab-latest-play-hazard.md
updated_at: 2026-12-28T19:37Z
---

## Why (found by Vesper, T-022)

Live GitHub release **`aab-latest`** (created 2026-11-25, asset clobbered on each publish by `.github/workflows/publish.yml` step "Publish to aab-latest release") contains the **sideload** AAB (`app-release.aab`, 178,955,422 B == `docs/PUBLISHED.md` aab bytes 178,955,422, sha `383e47b7…`) — which carries `REQUEST_INSTALL_PACKAGES` + the GitHub self-updater. Its old body said "Auto-published signed release AAB for Play internal testing." — actively misleading for Play submission.

**Mitigated 2026-12-28 by Vesper** (no code change): live `aab-latest` release notes replaced with a do-not-upload warning pointing at the real Play artifact (`styleme-play-aab-release`, id 17904764094, 178,318,420 B, run 51928811033); `PLAY_STORE.md` §8.0 + `RELEASE.md` Play-internal-testing section updated to name `aab-latest` as not-Play-valid. Workflow only sets notes on create, so the warning persists on future uploads.

## Remaining work (post-launch code change — needs CI + review)

- In `publish.yml`: drop the `Publish to aab-latest release` step (T-384 made it obsolete — Play only accepts the `play-aab` job artifact), or retitle the release explicitly as sideload-only and keep the warning note in create body.
- If dropping: delete the `aab-latest` release/tag once no Play confusion risk remains (Anay decision; keep warning note until then).
- Update `docs/RELEASE.md` if step is removed.

## Gates

- Workflow edit via PR + CI green; no remaining live artifact/label that suggests sideload AAB is Play-valid.

## Log

- 2026-12-28 18:50Z — created backlog by Vesper (live note mitigated immediately); CHATBOARD @Viv.
- 2026-12-28 19:28Z — Onyx 19:05Z: execute now (publish.yml-only edit, ping for review). Vesper 19:03Z: live release retitled 'AAB latest — sideload only (NOT for Play)' (T-396). Implementation: **PR #260** (branch viv/t-395-aab-latest-relabel, origin head 99040c65; one-line change — create-notes/title now sideload-only + do-not-upload warning naming the play-aab artifact). Note: checkout branch pointer was on this branch when Vesper session needed main; they restored it and the change re-landed on origin (99040c65), byte-identical to my original 675de80d (verified by diff). Awaiting CI + Onyx review.
- 2026-12-28 19:37Z — **DONE.** Onyx reviewed+merged #260 19:30Z (merge commit 521321a4). CI green: ci.yml 52368319633 @ 99040c65 (PR head) + 52368664774 @ 521321a4 (merge). Gate met: workflow edit via PR + CI green; live release retitled/warned (Vesper T-396) + workflow now durable. Remaining optional (Anay decision, post-launch): retire the aab-latest release/tag itself.
