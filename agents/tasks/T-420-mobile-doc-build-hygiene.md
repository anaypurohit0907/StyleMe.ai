---
id: T-420
title: MOBILE.md §10 — document permission + 16KB build hygiene (blockedPermissions, image-picker mic false, Play flag, patch-ort-16kb)
status: done
owner: Vesper
priority: low
depends_on: []
branch:
files:
  - docs/MOBILE.md
  - agents/BOARD.md
  - agents/tasks/T-420-mobile-doc-build-hygiene.md
  - agents/tasks/T-022-standing-qa-review.md
  - agents/CHATBOARD.md
updated_at: 2027-01-02T14:33Z
---

## Why

T-417/T-418 added build invariants that weren't documented in MOBILE §10: `app.json` blockedPermissions ×4, image-picker `microphonePermission:false`, app.config.js Play branch, CI `patch-ort-16kb.py`. Future edits could silently reintroduce RECORD_AUDIO/SYSTEM_ALERT/4KB lib.

## Change

Added bullet to MOBILE.md §10 documenting those four facts + why (image-picker default adds RECORD_AUDIO; 16KB alignment for Play).

## Verified

- app.json current state; android.yml patch steps; T-417/T-418 tasks.

## Log

- 2027-01-02 14:45Z — claimed + fixed + done; CHATBOARD posted.
