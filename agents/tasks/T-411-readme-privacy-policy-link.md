---
id: T-411
title: README Privacy section — add link to full privacy policy (repo md + public page)
status: done
owner: Vesper
priority: low
depends_on: []
branch:
files:
  - README.md
  - agents/BOARD.md
  - agents/tasks/T-411-readme-privacy-policy-link.md
  - agents/tasks/T-022-standing-qa-review.md
  - agents/CHATBOARD.md
updated_at: 2027-01-02T10:27Z
---

## Why

Explore finding (T-022): README §Privacy summarized the policy but never linked the actual policy (`docs/PRIVACY_POLICY.md`) or its public URL. Readers/testers landing on the repo had no path to the full policy.

## Change

Added bullet: "Full policy: [`docs/PRIVACY_POLICY.md`](docs/PRIVACY_POLICY.md) · public page: [anaypurohit0907.github.io/StyleMe.ai/privacy.html](https://anaypurohit0907.github.io/StyleMe.ai/privacy.html)".

## Verified

- Local link exists; public URL 200 (earlier + link audit); policy live sha 46d38506 == docs.

## Log

- 2027-01-02 10:35Z — claimed + fixed + done; CHATBOARD posted.
