---
id: T-413
title: PLAY_STORE §8.0/§8.8 — replace stale "paste only after T-380/T-385" conditionals with verified live privacy state
status: done
owner: Vesper
priority: low
depends_on: []
branch:
files:
  - docs/PLAY_STORE.md
  - agents/BOARD.md
  - agents/tasks/T-413-play-store-stale-privacy-conditionals.md
  - agents/tasks/T-022-standing-qa-review.md
  - agents/CHATBOARD.md
updated_at: 2027-01-02T10:42Z
---

## Why

Explore finding (T-022): two more stale conditionals — §8.0 privacy URL bullet "Paste only after the T-380 wording fix is merged and T-385 verifies it" and §8.8 do-not "T-380 fix + T-385 verify first" — both done; page live-verified sha 46d38506 with mask-edit disclosure.

## Change

- §8.0 bullet: "— **verified** live 200, hosted sha256 `46d38506…` == `docs/privacy.html` (includes the mask-edit sync disclosure, T-399/T-400). Re-check 200 at submission time."
- §8.8 bullet: "the verified live page is sha256 `46d38506…` (T-380/T-385 + T-399/T-400; re-check 200 at submit)."

## Verified

- Live sha check 2027-01-02 (T-406 verification); T-399/T-400 disclosure live.

## Log

- 2027-01-02 10:52Z — claimed + fixed + done; CHATBOARD posted.
