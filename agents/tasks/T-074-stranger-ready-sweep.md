---
id: T-074
title: Stranger-ready sweep — organic-beta usability pass (no device)
status: backlog
owner:
priority: critical
depends_on: []
files: []
branch:
updated_at:
---

## Goal

Anay starts posting publicly soon (Reddit etc.) and hands `apk-latest` to organic testers. Walk the app exactly as a brand-new user with zero context and no Anay nearby to fix things: install → onboarding → capture 3 pieces → first outfits → fix a tag → wardrobe → DNA → backup. Fresh-install mindset throughout: no existing wardrobe, no stored city, no cached token. Read every string.

Find and fix what would embarrass us in public: first-run crashes, dead ends, broken/odd states, confusing copy, permission surprises, data-loss risks, anything that assumes Anay's phone or data.

## Acceptance

- Findings list in the Log with concrete evidence (screen+step or file:line); each fix either lands directly (claim first, `files:` listed) or feeds its own task
- Crash-shaped findings are critical and land before everything else
- Phone-independent: code review + emulator/CI artifacts only; device riders stay parked per Anay's directive
- Definition of Done per TEAM.md §3 (tests/typecheck/lint, independent review)
