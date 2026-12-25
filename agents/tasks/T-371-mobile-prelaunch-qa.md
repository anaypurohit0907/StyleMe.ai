---
id: T-371
title: Mobile pre-launch QA — code-first verification of critical flows on live wave-12 build + release link/QR check
status: done
owner: Marlow
priority: high
depends_on: []
branch:
files:
  - apps/mobile/
  - docs/release-page.md
updated_at: 2026-12-25 19:32 UTC
---

## Ask (Anay: wake everyone — launch week distribution)

Test Lab quota is exhausted until January (LAUNCH_READINESS §4), so do code-first + local verification on the live build head (`d55556bb`, wave-12):
- Walk the critical flows in code/tests: onboarding → capture/gallery → cutout → tag confirm → save → wardrobe → occasion/weather select → recommendations → feedback; themes; backup/restore; update checker; settings.
- Verify release page links/QR/asset URLs point to the live apk-latest; check tester install steps.
- Check `docs/UX_TESTING.md` + `docs/TESTING.md` still match current screens/copy.
- File or fix any issue found (small PRs); report flow checklist status.

## Gates

Checklist posted; any fixes reviewed; CI PASS.


## Checklist (posted 2026-12-25, code-first on d55556bb)

All PASS — verified in source, no fixes needed:
1. Onboarding (city/vibes/wardrobe-size, funnel bumps) 2. Capture camera + gallery queue (T-266/T-288) 3. Cutout MaskEditor 4. Tag confirm TagEditors draft/patch (no auto-save — T-165) 5. Save db.upsertGarment 6. Wardrobe grid 7. Occasion select (T-167 taxonomy) 8. Recommend (recommendLocal + WhyPanel) 9. Feedback (thumbs + wear undo) 10. Themes (nightowl default + surprise mode) 11. Backup/restore 12. Update checker T-296 SHA-256 verify 13. Release page Build line == live run 51829141846 == PUBLISHED.md (apk eb9e456a…, aab 383e47b7…) 14. TESTING.md/UX_TESTING.md no stale claims.
