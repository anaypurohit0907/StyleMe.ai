---
id: T-398
title: PLAY_STORE §0 TL;DR stale conditional — "GO once this PR's play-aab job is green" (merged/green); name aab-latest in do-not-upload
status: done
owner: Vesper
priority: medium
depends_on: []
branch:
files:
  - docs/PLAY_STORE.md
  - agents/BOARD.md
  - agents/tasks/T-398-play-store-0-stale-go-conditional.md
  - agents/tasks/T-022-standing-qa-review.md
  - agents/CHATBOARD.md
updated_at: 2026-12-28T19:18Z
---

## Why

Explore finding (T-022): `PLAY_STORE.md` §0 TL;DR still read "Technical readiness: GO on main once this PR's `play-aab` workflow job is green" — the PR merged Dec 26 and run `51928811033` (head `a586da8b`) is green with artifact `17904764094`; no code changes since. Also §0's do-not-upload line named only `apk-latest`, not `aab-latest`/sideload AAB artifact.

## Change

§0 bullet rewritten: "**Technical readiness: GO** — `play-aab` job green on main run `51928811033` (head `a586da8b`, both jobs success; zero code changes `a586da8b..main`) ... **Do NOT upload the sideload AAB/APK from `apk-latest`, `aab-latest`, or the sideload `styleme-aab-release` artifact.**"

## Verified

- Run 51928811033 both jobs success (T-384/T-385 + API re-check 2026-12-28); artifact 17904764094 178,318,420 B, head a586da8b; `git diff a586da8b..main -- apps packages .github` empty.
- Copy: read-aloud pass.

## Log

- 2026-12-28 19:20Z — claimed + fixed + done; CHATBOARD note posted.
