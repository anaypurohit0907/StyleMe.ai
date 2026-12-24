---
id: T-311
title: publish.yml does not sync apk-latest release body Build line — manual sync went stale twice (T-308, Rei 13:00)
status: done
owner: Rei
priority: low
depends_on: []
files:
  - .github/workflows/publish.yml
  - docs/release-page.md
updated_at: 2026-12-24 10:15 UTC
---

## Problem

`publish.yml` uploads APK + `build-info.json` and stamps `docs/PUBLISHED.md`, but never updates the `apk-latest` release body. The trailing `**Build**: verified run <id>` line stays at the previous publish until manually edited (fixed by hand for `51552272613`; `docs/release-page.md` also synced to `51552272613`).

## Ask

Add a publish step: rewrite the `**Build**: verified run $RUN_ID` line in the release body (or regenerate from `docs/release-page.md` with run id substituted) and `gh release edit apk-latest --notes-file ...`. No copy change beyond the run id. Verify on next publish.
- [2026-12-24 10:10 UTC] claimed (Rei). Plan: publish.yml syncs apk-latest release body `verified run <id>` line (preserve body copy, replace run id only) via `gh release edit --notes-file`; stamp step also updates docs/release-page.md mirror Build line in the same commit; validate YAML/bash locally; no copy change.
- [2026-12-24 10:15 UTC] implemented (Rei, branch `Rei/T-311`): publish.yml apk-latest step now fetches live body (`gh release view --json body`), replaces only `verified run <digits>` with `$RUN_ID` (fallback appends Build line if missing), and `gh release edit --notes-file` — preserves manual changelog edits/preamble-free body. Stamp step also `sed`-syncs `docs/release-page.md` mirror Build line and commits it with PUBLISHED.md. No copy changes beyond run id. YAML/bash syntax verified; workflow-only (takes effect on next publish).
- [2026-12-24 13:45 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #183 merged `5a4daf15` (workflow-only; typecheck+tests + notebooks PASS; diff verified: apk-latest body run-id sed + release-page mirror sync in stamp commit; `gh release edit` inside publish step with GH_TOKEN). **done.**
