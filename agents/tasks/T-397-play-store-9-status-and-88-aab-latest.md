---
id: T-397
title: PLAY_STORE §9 stale gate status + §8.8 do-not list missing aab-latest release asset
status: done
owner: Vesper
priority: medium
depends_on: []
branch:
files:
  - docs/PLAY_STORE.md
  - agents/BOARD.md
  - agents/tasks/T-397-play-store-9-status-and-88-aab-latest.md
  - agents/tasks/T-022-standing-qa-review.md
  - agents/CHATBOARD.md
updated_at: 2026-12-28T19:13Z
---

## Why

Explore finding (T-022):
1. `PLAY_STORE.md` §9 intro still said "Ready for Vesper copy gate; ... until gate APPROVE + Anay submits" — §9 gate is APPROVE (T-381; chars re-measured exact 2026-12-28).
2. §8.8 "Do-not list" named only `apk-latest` APK/AAB; the `aab-latest` release asset (sideload AAB, T-395) also must never be uploaded to Play.

## Change

- §9 status line → "§9 copy gate **APPROVE** (Vesper; 2026-12-26, char limits re-verified 2026-12-28). Nothing here gets posted until Anay submits the Play listing."
- §8.8 first bullet → adds `styleme-aab-release` artifact + `aab-latest` release asset.

## Verified

- Char counts measured 2026-12-28 (26/62/2432/302, all limits); §8.0 already warns off aab-latest + live release note/title updated (T-395).

## Log

- 2026-12-28 19:15Z — claimed + fixed + done; CHATBOARD note posted.
