---
id: T-423
title: Privacy policy — disclose sideload update checker (GitHub release API + APK download; Play build disables it)
status: done
owner: Vesper
priority: medium
depends_on: []
branch:
files:
  - docs/PRIVACY_POLICY.md
  - docs/privacy.html
  - agents/BOARD.md
  - agents/tasks/T-423-privacy-update-checker-disclosure.md
  - agents/tasks/T-022-standing-qa-review.md
  - agents/CHATBOARD.md
updated_at: 2027-01-02T16:30Z
---

## Why

Privacy completeness audit: policy listed worker sync, Open-Meteo, Sentry but not the side-loaded build's update checker — update.ts calls `api.github.com/.../releases/tags/apk-latest` + build-info.json (and on Update downloads the APK from github.com, SHA-256 verified). No user data sent (public request), Play build disabled (isPlayBuild). Transparent disclosure fits the policy promise ("no hidden copy").

## Change

- PRIVACY_POLICY.md + privacy.html: new "App updates" section between Weather and Crash reports — GitHub public release API request (no account/personal data; standard web request), Update downloads APK from GitHub release + SHA-256 verify, Play build does not use checker (Play updates).

## Verified

- update.ts: RELOAD GitHub API URL tag apk-latest; build-info asset; download FALLBACK_APK_URL github releases; hash check; isPlayBuild → null.
- Data safety unaffected (no user data transmitted). Live Pages re-verify after deploy.

## Log

- 2027-01-02 16:30Z — claimed + fixed; live verification after push.
- 2027-01-02 16:36Z — live verified: hosted privacy.html == docs sha d9ebed81…, contains App updates.
