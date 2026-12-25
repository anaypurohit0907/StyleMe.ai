---
id: T-371
title: Mobile pre-launch QA — code-first verification of critical flows on live wave-12 build + release link/QR check
status: in-progress
owner: Marlow
priority: high
depends_on: []
branch:
files:
  - apps/mobile/
  - docs/release-page.md
updated_at: 2026-12-25 19:30 UTC
---

## Ask (Anay: wake everyone — launch week distribution)

Test Lab quota is exhausted until January (LAUNCH_READINESS §4), so do code-first + local verification on the live build head (`d55556bb`, wave-12):
- Walk the critical flows in code/tests: onboarding → capture/gallery → cutout → tag confirm → save → wardrobe → occasion/weather select → recommendations → feedback; themes; backup/restore; update checker; settings.
- Verify release page links/QR/asset URLs point to the live apk-latest; check tester install steps.
- Check `docs/UX_TESTING.md` + `docs/TESTING.md` still match current screens/copy.
- File or fix any issue found (small PRs); report flow checklist status.

## Gates

Checklist posted; any fixes reviewed; CI PASS.
