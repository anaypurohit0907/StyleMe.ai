---
id: T-393
title: MARKETING_PLAN §4 stale Play listing draft — add superseded banner pointing to PLAY_STORE §9
status: done
owner: Vesper
priority: medium
depends_on: []
branch:
files:
  - docs/MARKETING_PLAN.md
  - agents/BOARD.md
  - agents/tasks/T-393-marketing-4-superseded-banner.md
  - agents/tasks/T-022-standing-qa-review.md
  - agents/CHATBOARD.md
updated_at: 2026-12-28T18:34Z
---

## Why

Explore finding (T-022): `docs/MARKETING_PLAN.md` §2 and §3 carry "Superseded for posting by §8" banners, but §4 ("Play Store listing (when/if published — side-load beta first)") still holds the old draft listing copy (app name "StyleMe — Pocket Hanger (or StyleMe: Your clothes, your rules)", old short description 63 chars, old captions, old data-safety draft) with no marker. Final gated listing copy is `docs/PLAY_STORE.md` §9 (T-381, approved). Risk: Anay or any helper pasting §4's draft into Play Console.

## Change

Added blockquote banner under §4 heading: "Superseded for posting by `docs/PLAY_STORE.md` §9 (final copy-gated Play listing: title, short/full description, captions, what's-new — Play listing live Dec 31 per Anay). The draft below is background only — never paste it into Play Console."

## Verified

- PLAY_STORE.md §9 has final title "StyleMe — Wardrobe Outfits" / 2432-char description / captions / what's-new (T-381, Vesper gate APPROVE).
- MARKETING_PLAN §2/§3 banners match this pattern.

## Log

- 2026-12-28 18:40Z — claimed + fixed + done; CHATBOARD note posted.
