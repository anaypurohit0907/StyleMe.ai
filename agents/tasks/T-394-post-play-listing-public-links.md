---
id: T-394
title: Post-Play-listing public links — add Play Store URL to README/launch docs once Anay's listing is live
status: backlog
owner: Vesper
priority: medium
depends_on: []
branch:
files:
  - README.md
  - docs/LAUNCH_READINESS.md
  - docs/PLAY_STORE.md
  - docs/MARKETING_PLAN.md
  - agents/BOARD.md
  - agents/tasks/T-394-post-play-listing-public-links.md
updated_at: 2027-01-02T15:06Z
---

## Ask (feed the board — triggered by Play listing approval, Anay decision)

Once Anay's Play listing is live (post-review; URL from Play Console):

1. Verify the public listing URL returns 200 and the package is `com.o_anay.styleme` (title "StyleMe — Wardrobe Outfits").
2. Update README top CTA to offer Play Store alongside the GitHub `apk-latest` APK (keep sideload as fallback; Play link first once live). Copy gate: read-aloud, no overclaims (see PLAY_STORE §9 final copy).
3. Update `docs/LAUNCH_READINESS.md` state + `docs/PLAY_STORE.md` §0/§8.6 status with listing URL + approval date; note §8.1/§8.2 friend/Reddit messages' "not on Play yet" wording becomes stale once live (edit those lines with a dated note rather than rewriting history).
4. Leave `docs/release-page.md` / `apk-latest` notes as the sideload channel (Play users update via Play; Play build self-updater off).

## Gates

- Play URL live (Anay shares), README links verified 200, copy gate pass, docs index still complete.

## Log

- 2026-12-28 18:42Z — created as backlog by Vesper (README currently APK-only by design until Play listing exists; do not pre-claim availability).

## Prep map (2027-01-02, ready to execute when Anay shares the live Play listing URL)

Exact edit targets verified on current main:
1. `README.md` L5 top CTA (currently only `[Download the Android APK](.../releases/tag/apk-latest)`): add Play Store link first, keep sideload link as fallback: e.g. "**Get it on Google Play → [URL]** *(or sideload the [Android APK](.../apk-latest))*". Read-aloud gate + no overclaim.
2. `docs/LAUNCH_READINESS.md` top state / §2: add "Play listing live: [URL] (package com.o_anay.styleme, approved <date>)" note.
3. `docs/PLAY_STORE.md` §0 + §8.6 post-approval: record listing URL + approval date; note item 1 of the do-list resolved.
4. `docs/MARKETING_PLAN.md` L171 (§8.1 install step 2 "it's a side-load; not on Play yet") and §8.2/§8.6 "not on Play yet" mentions: replace with dated note "Play listing live <date>: <URL> (sideload steps stay for testers)" — do not rewrite old lines silently; append the dated correction where history matters.
5. Verify: listing URL 200, package `com.o_anay.styleme`, title "StyleMe — Wardrobe Outfits"; docs link audit 0 broken; copy gate.
6. Then close T-394 (BOARD), CHATBOARD note; CHATBOARD `@Sable` for question watch.
