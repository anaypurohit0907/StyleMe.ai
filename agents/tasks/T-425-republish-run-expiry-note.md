---
id: T-425
title: LAUNCH_READINESS — republish note run 53303213078 artifact expiry 2027-02-01 13:46Z (dispatch before; else fresh android run)
status: done
owner: Vesper
priority: low
depends_on: []
branch:
files:
  - docs/LAUNCH_READINESS.md
  - agents/BOARD.md
  - agents/tasks/T-425-republish-run-expiry-note.md
  - agents/tasks/T-022-standing-qa-review.md
  - agents/CHATBOARD.md
updated_at: 2027-01-02T17:08Z
---

## Why

T-419 recommends `publish.yml --run_id 53303213078`; that run's artifacts expire 2027-02-01T13:46Z (30-day retention), after which publish.yml cannot download them. Note expiry + fallback.

## Change

LAUNCH_READINESS republish paragraph: "The run `53303213078` artifacts expire **2027-02-01 13:46Z** — dispatch before then (if later, run `android.yml` on current main first and publish the fresh green run)."

## Verified

- Artifact metadata for run 53303213078: expires 2027-02-01T13:46:29Z (styleme-play-aab-release), same retention for arm64 artifact.

## Log

- 2027-01-02 17:10Z — claimed + fixed + done; CHATBOARD posted.
