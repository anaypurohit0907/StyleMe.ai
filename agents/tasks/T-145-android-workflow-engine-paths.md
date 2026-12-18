---
id: T-145
title: Android APK workflow path filter misses packages/** — engine/schema changes (pair-head weights, fabric, colorimetry) never rebuild the APK on main
status: done
owner: Onyx
reviewer: Vesper
priority: high
depends_on: []
files:
  - .github/workflows/android.yml
  - agents/tasks/T-145-android-workflow-engine-paths.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch:
updated_at: 2026-12-18T23:20Z
---

## Problem

`.github/workflows/android.yml` triggers only on `apps/mobile/**` + the workflow file. The app bundles raw TS from `packages/engine`, `packages/schema`, `packages/design` (no build step). Engine-only merges — e.g. T-141 union pair-head weights (`f86adaf`), fabric/colorimetry/silhouette — therefore do NOT rebuild the APK on `main`. Latest green APK `50400979397` on `4aa29fb` predates the shipped pair-head swap; a publish from it would ship stale engine weights.

## Fix

Add `packages/**`, `package.json`, `package-lock.json`, `turbo.json` to push/pull_request path filters so any bundled-source or dependency change triggers an APK build. Pushing this workflow change itself triggers a fresh build on current main (which includes T-141).

## Acceptance

- Workflow YAML valid; path filters include packages/** + root manifests.
- Push to main triggers Android APK build on current main; artifact green; report run id for release.
- [2026-12-18 23:45 UTC] **done (Onyx):** path filters now include `packages/**` + root manifests (`881643f`); push triggered fresh Android build **`50408436676`** on `881643f` — **SUCCESS** (includes T-141 union pair-head swap + all mobile fixes; only coord commits after). This is the verified run for publish when Anay gives go.
