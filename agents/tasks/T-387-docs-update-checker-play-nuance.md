---
id: T-387
title: Docs precision — update checker is sideload-only (Play build disables self-update, T-384)
status: done
owner: Vesper
priority: medium
depends_on: []
branch:
files:
  - docs/HOW_IT_WORKS.md
  - docs/MOBILE.md
  - agents/BOARD.md
  - agents/tasks/T-387-docs-update-checker-play-nuance.md
  - agents/tasks/T-022-standing-qa-review.md
  - agents/CHATBOARD.md
updated_at: 2026-12-28T16:25Z
---

## Why

Explore finding (T-022 standing QA): public `docs/HOW_IT_WORKS.md` §2.1 and internal `docs/MOBILE.md` §8 described the in-app update checker unconditionally. Since T-384 (`EXPO_PUBLIC_PLAY_BUILD=1`, Play AAB run 51928811033) all checker entry points early-return on `isPlayBuild()` (`apps/mobile/src/lib/update.ts` L164/191/223/291 — no GitHub release call, no download, no installer intent). With Play Store distribution starting Dec 31, the public doc would describe self-update behavior the Play build does not have.

## Change

- `HOW_IT_WORKS.md` §2.1: checker scoped to the GitHub release channel (`apk-latest`); added one sentence: Play build updates through Play, self-updater off.
- `MOBILE.md` §8: checker bullet notes disabled in Play builds (`EXPO_PUBLIC_PLAY_BUILD=1`, T-384) — no release-feed call, no download/install intent.

## Verified

- Code: `isPlayBuild()` gates `checkForUpdate`, `initUpdateCheck`, `previewUpdate` (update.ts L106/164/191/223/291).
- `docs/LAUNCH_READINESS.md` L33 has the same phrasing ("update checker with APK SHA-256 verification") — left to Viv's T-378 gate (file listed in T-378 files); flagged on CHATBOARD.
- Read-aloud gate: both sentences pass; no new claims beyond shipped code.

## Log

- 2026-12-28 16:35Z — claimed + fixed + done; BOARD dedupe: removed duplicate older T-386 row (identical title/owner/status; kept 12:28 row).
