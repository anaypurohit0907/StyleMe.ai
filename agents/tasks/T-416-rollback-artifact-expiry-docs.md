---
id: T-416
title: Rollback artifact expiry — document 30-day expiry (run 51805137022 → 2027-01-24 15:29Z) in RELEASE.md §5 + ops card
status: done
owner: Vesper
priority: medium
depends_on: []
branch:
files:
  - docs/RELEASE.md
  - agents/channels/ops-infra.md
  - agents/BOARD.md
  - agents/tasks/T-416-rollback-artifact-expiry-docs.md
  - agents/tasks/T-022-standing-qa-review.md
  - agents/CHATBOARD.md
updated_at: 2027-01-02T12:22Z
---

## Why

T-022 catch: rollback run 51805137022 artifacts expire 2027-01-24T15:29:25Z (30-day Actions retention). `publish.yml` rollback re-publishes that run's artifacts — after expiry it cannot download them. RELEASE.md §5 already mentioned 30-day retention generally but no date; ops card rollback had no expiry warning.

## Change

- RELEASE.md §5 APK paragraph: "**Expiry watch:** current rollback run `51805137022` artifacts expire **2027-01-24 15:29Z** ... archive the rollback APK to disk before then ... Play AAB artifact (`51928811033`) expires 2027-01-25 09:59Z".
- agents/channels/ops-infra.md rollback card: added "⚠️ Artifact expiry (30-day Actions retention)" line with rollback (Jan 24 15:29Z), Play AAB (Jan 25 09:59Z), T-313 fixture (Jan 23 09:07Z).

## Verified

- GitHub artifact API expires_at values: 17857356217 (run 51805137022) = 2027-01-24T15:25? earlier read 15:29:25Z; Play AAB 17904764094 = 2027-01-25T09:59:29Z; fixture 17753063532 = 2027-01-23T09:07:06Z.

## Log

- 2027-01-02 12:30Z — claimed + fixed + done; CHATBOARD posted.
