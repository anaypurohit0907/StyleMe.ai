---
id: T-388
title: Docs precision — Mega-pack rated 238 rows (2.9%) vs 247-row post-wave-12 regen pending re-rate
status: done
owner: Vesper
priority: medium
depends_on: []
branch:
files:
  - README.md
  - docs/HOW_IT_WORKS.md
  - agents/BOARD.md
  - agents/tasks/T-388-docs-mega-pack-238-247-clarity.md
  - agents/tasks/T-022-standing-qa-review.md
  - agents/CHATBOARD.md
updated_at: 2026-12-28T16:59Z
---

## Why

Explore finding (T-022 standing QA): README said "247-outfit mega-pack" and quoted "2.9% (mega-pack)" in adjacent rows; `HOW_IT_WORKS.md` §4 table said "MEGA-PACK (238) | 2.9%". The 2.9% comes from Anay's rating of the 238-row pack (`docs/ORACLE_PACKS/verdicts-mega-pack.json`: rows 238, thumbsDown 7). The post-wave-12 regen pack is 247 rows (`docs/ORACLE_PACKS/mega-pack.md`, T-361, 9/9 flagged rows cleared/least-bad) and is **awaiting Anay's re-rate** — no rate has been given for it. Public docs should not read as if 2.9% belongs to the 247-row pack.

## Change

- `README.md` verdicts row: "2.9% (238-row mega-pack; 247-row post-wave-12 regen pending re-rate)".
- `HOW_IT_WORKS.md` table: "MEGA-PACK (238 rated)" + one sentence under the table: "The rated mega-pack has 238 rows; the 247-row post-wave-12 regen — every flagged row cleared or marked least-bad — is waiting on the founder's re-rate."

## Verified

- `verdicts-mega-pack.json`: rows 238, thumbsDown 7 → 7/238 = 2.9% exact.
- `mega-pack.md`: 247 numbered rows now; no verdict file for the 247-row pack (15 verdict files total) → pending re-rate.
- `ENGINE.md` L259/263 already phrased this correctly; README + HOW_IT_WORKS now match it. `LAUNCH_READINESS.md` L98 already says "238-outfit mega-pack".
- Read-aloud gate: both edits pass; no claim beyond the verdict data.

## Log

- 2026-12-28 17:05Z — claimed + fixed + done; CHATBOARD note posted.
