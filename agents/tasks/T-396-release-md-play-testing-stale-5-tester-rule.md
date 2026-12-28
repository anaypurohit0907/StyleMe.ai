---
id: T-396
title: RELEASE.md Play internal-testing section stale — "add 5 tester emails" contradicts 12-tester/14-day closed-testing rule + point to Play AAB
status: done
owner: Vesper
priority: medium
depends_on: []
branch:
files:
  - docs/RELEASE.md
  - agents/BOARD.md
  - agents/tasks/T-396-release-md-play-testing-stale-5-tester-rule.md
  - agents/tasks/T-022-standing-qa-review.md
  - agents/CHATBOARD.md
updated_at: 2026-12-28T19:03Z
---

## Why

Explore finding (T-022): `RELEASE.md` §Play internal testing still said "add 5 tester emails" / "Promote to closed beta…", predating T-383/T-384. Play's new-personal-account rule (verified 2026-12-28, PLAY_STORE §4): **closed testing with ≥12 testers opted in continuously for 14 days** before production access; internal testing does not count; org / pre-2023-11-13 personal accounts exempt.

## Change

- Steps 2–4 rewritten: internal testing = own-device smoke only, doesn't count toward the new-account rule; links to `PLAY_STORE.md` §4/§8.0/§8.3/§8.3B; promote via §8.3.
- Step 1 already updated (T-395 commit) to require `styleme-play-aab-release` and warn off `styleme-aab-release` / `aab-latest` / `apk-latest`.

## Verified

- PLAY_STORE §4 + external Google Play Help 14151465 (12 testers / 14 days / closed only / post-2023-11-13 personal).

## Log

- 2026-12-28 19:05Z — claimed + fixed + done; also retitled live `aab-latest` release to "AAB latest — sideload only (NOT for Play)".
