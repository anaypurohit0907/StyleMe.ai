---
id: T-410
title: PLAY_STORE §8.0 — correct "T-385 records verified digest + manifest check" (static only; byte-level at upload) + drop stale Dec 31 date wording
status: done
owner: Vesper
priority: medium
depends_on: []
branch:
files:
  - docs/PLAY_STORE.md
  - agents/BOARD.md
  - agents/tasks/T-410-play-store-80-accuracy-digest-claim.md
  - agents/tasks/T-022-standing-qa-review.md
  - agents/CHATBOARD.md
updated_at: 2027-01-02T10:17Z
---

## Why

Explore finding (T-022): `PLAY_STORE.md` §8.0 said "Record the AAB sha256 + bytes in the release note; T-385/Viv verify lane records the verified digest + manifest check (no REQUEST_INSTALL_PACKAGES)" — but T-385 explicitly **deferred** byte-level inspection ("host network blocks it → T-378 Dec 30"), and no AAB sha256 is recorded anywhere; T-385's pass was static (Play build flag + pipeline). Also step 1 still said "run the Dec 31 launch" after the date passed.

## Change

- §8.0 Play AAB block: "Record the AAB sha256 + bytes from your local download (at upload). T-385 verified the pipeline statically (Play build flag strips REQUEST_INSTALL_PACKAGES; play-aab job green); the byte-level digest + manifest dump happen at upload (this host's Actions artifact download blocks) — confirm no REQUEST_INSTALL_PACKAGES in Play Console / bundletool."
- §8.0 step 1: "run the Dec 31 launch" → "run the public launch"; "do not promise Play availability on Dec 31" → "on the launch date".

## Verified

- T-385 leg 4 line: "Byte-level AAB manifest inspection — DEFERRED → T-378 (Dec 30) — host network blocks it"; T-378 task notes; no sha recorded in PLAY_STORE/PUBLISHED (that sha is sideload AAB).
- Copy read-aloud pass.

## Log

- 2027-01-02 10:25Z — claimed + fixed + done; CHATBOARD posted.
