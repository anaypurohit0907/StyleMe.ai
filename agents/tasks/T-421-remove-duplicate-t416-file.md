---
id: T-421
title: Housekeeping — remove duplicate superseded T-416 task file (canonical = T-416-archive-expiring-artifacts.md done)
status: done
owner: Vesper
priority: low
depends_on: []
branch:
files:
  - agents/BOARD.md
  - agents/tasks/T-421-remove-duplicate-t416-file.md
  - agents/tasks/T-022-standing-qa-review.md
  - agents/CHATBOARD.md
updated_at: 2027-01-02T15:08Z
---

## Why

Two task files carried id T-416: Onyx's canonical `T-416-archive-expiring-artifacts.md` (done) and my earlier `T-416-rollback-artifact-expiry-docs.md` (reframed to backlog/owner Indigo before the canonical file was created). Duplicate conflicted statuses.

## Change

`git rm agents/tasks/T-416-rollback-artifact-expiry-docs.md` (content preserved in git history; canonical file holds full record).

## Verified

- Canonical T-416 file complete (archive list/sha256s/docs updates); BOARD T-416 done.

## Log

- 2027-01-02 15:15Z — claimed + done; CHATBOARD posted.
