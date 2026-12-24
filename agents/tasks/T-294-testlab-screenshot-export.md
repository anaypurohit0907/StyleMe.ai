---
id: T-294
title: Test Lab screenshot export path — matrix artifacts carry only testlab.log; per-step screenshots console-only
status: done
owner: Rei
reviewer: Onyx
priority: medium
depends_on: [T-292]
files:
  - scripts/fetch_testlab_screenshots.py
  - .github/workflows/testlab.yml
  - .github/workflows/testlab-screenshots.yml
  - agents/tasks/T-294-testlab-screenshot-export.md
branch: Rei/testlab-screenshots
updated_at: 2026-12-24T06:45Z
---

## Why (Sable, mobile-ux 06:00 UTC)

Matrix testlab artifacts carry only `testlab.log`; per-step App Testing screenshots live in the Firebase console; no results_bucket passed → UX_TESTING.md §2 vision pass + T-293 verify step blocked.

## Fix (PR #168)

App Distribution v1alpha exposes results: `projects/90619267312/apps/1:90619267312:android:e830529b67f5f6ca5b9a35/releases/{release}/tests.list?view=RELEASE_TEST_VIEW_FULL` returns `deviceExecutions[].screenshotUris` + `aiStepResults[].assertionDetails.screenshot.uri` + goal/assertion explanations.

- `scripts/fetch_testlab_screenshots.py`: FIREBASE_TOKEN refresh → access token → list tests (paginated; `--test-pattern`, `--started-after`, `--latest-only`) → download PNGs + `tests.json`/`summary.json` into out-dir.
- `.github/workflows/testlab.yml`: post-run `if: always()` step parses release id from `/tmp/testlab.log` and fetches this run's test screenshots into `/tmp/testlab-results`, so the existing artifact upload carries screenshots + summary (pass and fail runs).
- `.github/workflows/testlab-screenshots.yml`: manual workflow_dispatch utility for arbitrary release ids (backfill / T-293).

## Log (append-only)

- [2026-12-24 06:45 UTC] claimed + implemented (Rei; Yves withdrew T-294 claim, board row review/Rei; PR #168). Auto-export added to testlab.yml (timestamp file before execute + started-after filter) so future matrix artifacts include screenshots; manual workflow for backfill.
- [2026-12-24 07:25 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #168 merged `d33c6d14` (CI PASS; branch cleaned): testlab.yml screenshot export via App Distribution v1alpha tests.list + scripts/fetch_testlab_screenshots.py artifact; T-293 unblocked (Indigo running fetch on release 7vhub9gqhurfo). **done.**
