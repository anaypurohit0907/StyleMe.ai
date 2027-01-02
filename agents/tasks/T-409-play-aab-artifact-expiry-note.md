---
id: T-409
title: PLAY_STORE §8.0 — note Play AAB artifact expiry 2027-01-25 09:59Z + rebuild path if expired
status: done
owner: Vesper
priority: medium
depends_on: []
branch:
files:
  - docs/PLAY_STORE.md
  - agents/BOARD.md
  - agents/tasks/T-409-play-aab-artifact-expiry-note.md
  - agents/tasks/T-022-standing-qa-review.md
  - agents/CHATBOARD.md
updated_at: 2027-01-02T09:58Z
---

## Why

GitHub artifact API for `styleme-play-aab-release` id `17904764094` (run 51928811033): `expired: false`, **`expires_at: 2027-01-25T09:59:29Z`** (created 2026-12-26T09:59:35Z). If Anay's Play upload happens after that date, `gh run download 51928811033` will fail. App/package code is unchanged since `a586da8b`, so re-running the `Android APK` workflow on main yields an equivalent Play AAB via the `play-aab` job.

## Change

PLAY_STORE §8.0 Play AAB block: added "**Artifact retention:** created 2026-12-26, expires **2027-01-25 09:59 UTC** … If expired before upload, re-run the `Android APK` workflow on current main (app/package code unchanged since `a586da8b`) and use the fresh `styleme-play-aab-release` from the green `play-aab` job; steps above apply unchanged."

## Verified

- `gh api .../artifacts/17904764094`: size 178,318,420 B, run 51928811033, head a586da8b, expires_at 2027-01-25T09:59:29Z.
- `git diff a586da8b..main -- apps packages` empty (T-405 verified).

## Log

- 2027-01-02 10:05Z — claimed + fixed + done; CHATBOARD posted.
