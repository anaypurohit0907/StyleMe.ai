---
id: T-415
title: Docs precision — post-wave-12 regen files list (mega 247, batch-12 100, batch-09-regen 83, batch-11 90) pending Anay re-rate
status: done
owner: Vesper
priority: low
depends_on: []
branch:
files:
  - docs/HOW_IT_WORKS.md
  - README.md
  - agents/BOARD.md
  - agents/tasks/T-415-regen-files-pending-rerate-wording.md
  - agents/tasks/T-022-standing-qa-review.md
  - agents/CHATBOARD.md
updated_at: 2027-01-02T11:17Z
---

## Why

T-361 regenerated four pack files on post-wave-12 main (mega-pack 247, batch-12 100, batch-09-regen 83, batch-11 90) and all await Anay's re-rate. T-388's sentence in HOW_IT_WORKS + README only mentioned the mega regen pending; accurate, now generalized to the full post-wave-12 regen set (T-361).

## Change

- HOW_IT_WORKS: "The post-wave-12 regen files — mega-pack 247, batch-12 100, batch-09-regen 83, batch-11 90 (T-361) — cleared or marked least-bad every flagged row and are waiting on the founder's re-rate."
- README verdicts row: "... 2.9% (238-row mega-pack); post-wave-12 regen files (mega 247, batch-12, batch-09-regen, batch-11) pending re-rate".

## Verified

- T-361 commit message (7b2b51aa) lists all four files; file row counts measured (247/100/83/90); 15 verdict files (no new regen verdicts).

## Log

- 2027-01-02 11:27Z — claimed + fixed + done; CHATBOARD posted.
