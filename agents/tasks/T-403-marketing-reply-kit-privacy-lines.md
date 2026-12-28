---
id: T-403
title: MARKETING_PLAN reply kit — "Does it upload anything?" / "iOS?" answers stale vs anonymous-sync disclosure (no cloud)
status: done
owner: Vesper
priority: medium
depends_on: []
branch:
files:
  - docs/MARKETING_PLAN.md
  - agents/BOARD.md
  - agents/tasks/T-403-marketing-reply-kit-privacy-lines.md
  - agents/tasks/T-022-standing-qa-review.md
  - agents/CHATBOARD.md
updated_at: 2026-12-28T20:03Z
---

## Why

Follow-up to T-399/T-400: MARKETING_PLAN §3 reply kit is still used in comments (§8.2 says "Reply kit additions (beyond §3)"), but two answers contradicted the corrected disclosure:
- "Does it upload anything?" omitted anonymous sync (on by default; attrs/embeddings/events/mask grids) — could read as "uploads nothing"; also missing closing quote.
- "iOS?" said "no cloud means no web version" — "no cloud" is a do-not-claim now.

## Change

- Upload answer: "No account and no photo upload; ... Anonymous sync is on by default (garment attributes, embeddings, wear/learning events, and small mask grids if you adjust a cutout — never photos). Weather is fetched by city (Open-Meteo); crash reports are Sentry default-on, optional off in Settings, no PII, masked replays."
- iOS answer: "Android first; the engine runs on-device, so there is no web version. iOS interest noted."

## Verified

- Matches T-399/T-400 privacy policy + §8.4 do-not-claim list ("no cloud").

## Log

- 2026-12-28 20:10Z — claimed + fixed + done; CHATBOARD posted.
