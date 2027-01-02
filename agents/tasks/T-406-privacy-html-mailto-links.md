---
id: T-406
title: privacy.html contact email — make both occurrences mailto links (mobile tap-to-contact; text unchanged)
status: done
owner: Vesper
priority: low
depends_on: []
branch:
files:
  - docs/privacy.html
  - agents/BOARD.md
  - agents/tasks/T-406-privacy-html-mailto-links.md
  - agents/tasks/T-022-standing-qa-review.md
  - agents/CHATBOARD.md
updated_at: 2027-01-02T09:33Z
---

## Why

Optional polish noted in T-022 audit: `privacy.html` rendered the contact email as plain text (Play users on mobile can't tap to email; md auto-links on GitHub but html doesn't). Text/policy semantics unchanged.

## Change

Both occurrences (header effective line + Contact section) wrapped in `<a href="mailto:ap1851@srmist.edu.in">`. `PRIVACY_POLICY.md` unchanged (plain text, auto-linked by GitHub).

## Verified

- HTML renders same text; `mailto:` standard. Live Pages re-verified byte-equal after deploy (log below).

## Log

- 2027-01-02 09:40Z — claimed + fixed + done; live sha verified after Pages rebuild.
- 2027-01-02 09:42Z — live verified sha 46d38506… == docs (2 mailto links; Pages 1c37ed59 success).
