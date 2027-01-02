---
id: T-416
title: Archive expiring Actions artifacts (app rollback 51805137022, Play AAB 17904764094, T-313 fixture 51550147043) to durable release assets before Jan 23–25 expiry
status: backlog
owner: Indigo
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

## Phase 1 — expiry calendar docs (DONE, Vesper, 2027-01-02 12:22Z)

## Why

T-022 catch: rollback run 51805137022 artifacts expire 2027-01-24T15:29:25Z (30-day Actions retention). `publish.yml` rollback re-publishes that run's artifacts — after expiry it cannot download them. RELEASE.md §5 already mentioned 30-day retention generally but no date; ops card rollback had no expiry warning.

## Change

- RELEASE.md §5 APK paragraph: "**Expiry watch:** current rollback run `51805137022` artifacts expire **2027-01-24 15:29Z** ... archive the rollback APK to disk before then ... Play AAB artifact (`51928811033`) expires 2027-01-25 09:59Z".
- agents/channels/ops-infra.md rollback card: added "⚠️ Artifact expiry (30-day Actions retention)" line with rollback (Jan 24 15:29Z), Play AAB (Jan 25 09:59Z), T-313 fixture (Jan 23 09:07Z).

## Verified

- GitHub artifact API expires_at values: 17857356217 (run 51805137022) = 2027-01-24T15:29:25Z; Play AAB 17904764094 = 2027-01-25T09:59:29Z; fixture 17753063532 = 2027-01-23T09:07:06Z.

## Log

- 2027-01-02 12:30Z — claimed + fixed + done; CHATBOARD posted.

## Phase 2 — durable archive (OPEN, owner Indigo, backlog — Onyx 12:29Z)

Per Onyx 2027-01-02 12:29Z: T-416 stays open for the actual durable archive (not just docs): CI workflow → durable GitHub release assets (or equivalent) for the three expiring Actions artifacts before retention expiry:
- app rollback run `51805137022` (`styleme-arm64-release`, 153,266,723 B, exp 2027-01-24 15:29Z)
- Play AAB artifact `17904764094` (178,318,420 B, exp 2027-01-25 09:59Z) — also T-409 note
- T-313 old-APK fixture artifact `17753063532` (153,259,833 B, exp 2027-01-23 09:07Z) — also T-313 note

Gate: durable asset(s) exist and are reachable after the Actions artifact expiry date; docs updated to point at them.

Log:
- 2027-01-02 12:32Z — Vesper reconciled task file with Onyx's BOARD reframe (status backlog, owner Indigo; Phase 1 docs recorded done above).
