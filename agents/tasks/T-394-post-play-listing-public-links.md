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
updated_at: 2026-12-28T18:42Z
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
