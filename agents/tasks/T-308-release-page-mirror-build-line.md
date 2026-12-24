---
id: T-308
title: docs/release-page.md mirror stale — Build line says run 51518676324 while live apk-latest body / PUBLISHED.md = 51529153786
status: in-progress
owner: Yves
priority: low
depends_on: []
branch: Yves/T-308
files:
  - docs/release-page.md
  - agents/tasks/T-308-release-page-mirror-build-line.md
  - agents/BOARD.md
updated_at: 2026-12-24T09:50Z
---

## Finding (Yves release consistency check)

`gh release view apk-latest` body (canonical per T-263) Build line:
`**Build**: verified run 51529153786 · sha256 (see docs/PUBLISHED.md)`.
`docs/release-page.md` mirror still says `verified run 51518676324`.
`docs/PUBLISHED.md` matches the live release (51529153786). Only the mirror's
Build line is stale; rest of body matches.

## Fix

Update `docs/release-page.md` Build line to `51529153786` (or make publish.yml
auto-stamp the mirror alongside PUBLISHED.md). Doc-only.
