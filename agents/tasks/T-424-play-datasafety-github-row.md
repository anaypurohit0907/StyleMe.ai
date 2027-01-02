---
id: T-424
title: PLAY_STORE §3 — add GitHub to data-shared contact points (sideload update check; no user data; matches privacy T-423)
status: done
owner: Vesper
priority: low
depends_on: []
branch:
files:
  - docs/PLAY_STORE.md
  - agents/BOARD.md
  - agents/tasks/T-424-play-datasafety-github-row.md
  - agents/tasks/T-022-standing-qa-review.md
  - agents/CHATBOARD.md
updated_at: 2027-01-02T16:43Z
---

## Why

T-423 disclosed the GitHub update checker in the privacy policy; §3 Data safety "Data shared with third parties" listed only Sentry/Open-Meteo/Cloudflare. Consistency: add GitHub (no user data sent; Play build disabled).

## Change

§3 row updated with GitHub + notes reference T-423.

## Verified

- update.ts endpoints (api.github.com release tag + build-info; github.com APK download); isPlayBuild disable; no user data fields.

## Log

- 2027-01-02 16:50Z — claimed + fixed + done; CHATBOARD posted.
