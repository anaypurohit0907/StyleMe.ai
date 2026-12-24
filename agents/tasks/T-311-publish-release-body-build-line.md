---
id: T-311
title: publish.yml does not sync apk-latest release body Build line — manual sync went stale twice (T-308, Rei 13:00)
status: backlog
owner:
priority: low
depends_on: []
files:
  - .github/workflows/publish.yml
  - docs/release-page.md
updated_at: 2026-12-24T10:00Z
---

## Problem

`publish.yml` uploads APK + `build-info.json` and stamps `docs/PUBLISHED.md`, but never updates the `apk-latest` release body. The trailing `**Build**: verified run <id>` line stays at the previous publish until manually edited (fixed by hand for `51552272613`; `docs/release-page.md` also synced to `51552272613`).

## Ask

Add a publish step: rewrite the `**Build**: verified run $RUN_ID` line in the release body (or regenerate from `docs/release-page.md` with run id substituted) and `gh release edit apk-latest --notes-file ...`. No copy change beyond the run id. Verify on next publish.
