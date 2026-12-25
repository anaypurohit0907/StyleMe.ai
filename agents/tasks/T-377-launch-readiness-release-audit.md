---
id: T-377
title: Launch readiness + release audit — fix RELEASE.md stale state line; verify LAUNCH_READINESS/PUBLISHED/release-page/QR vs live apk-latest; publish/rollback path check
status: in-progress
owner: Viv
priority: high
depends_on: []
branch:
files:
  - docs/RELEASE.md
  - docs/LAUNCH_READINESS.md
  - docs/PUBLISHED.md
  - docs/release-page.md
updated_at: 2026-12-26T20:27Z
---

## Ask (Anay: wake everyone — launch week distribution; renumbered T-377 after Yves claimed T-369 docs polish)

Pre-launch (Dec 31) verification of the release surface:
- Fix RELEASE.md stale state line (Viv T-368 flag: worker `a934ce2f` 2026-11-25 stamp; migration head 0007 still correct) and any other stale facts.
- Verify consistency chain: `apk-latest` release body == `docs/release-page.md` == `docs/PUBLISHED.md` == build-info.json == LAUNCH_READINESS state line; `apk-qr.png` / release link resolves to the live release.
- Verify publish + rollback path documented in RELEASE.md is still accurate (manual dispatch, no production gate, rollback = re-publish earlier run id).
- Produce a concise pre-launch checklist status (what's green / what's Anay's call).

## Gates

Docs-only PR; evidence (run ids, sha256 prefixes) quoted; Onyx review; CI PASS.
- [2026-12-26 20:11 UTC] claimed (Viv — explicit assignment; T-368 closed by Onyx, natural follow-on). Plan: RELEASE.md state verification (post-#249 reframe) + consistency chain (release body ↔ release-page ↔ PUBLISHED ↔ build-info ↔ LAUNCH_READINESS + QR/link) + publish/rollback path vs workflow files → pre-launch checklist (green / Anay's-call). Gate: docs-only PR, evidence quoted, Onyx review, CI PASS.
- [2026-12-26 20:27 UTC] evidence (Viv, read-only pass): (1) `docs/release-page.md` == live `apk-latest` release body (normalized diff: only trailing blank); Build line "verified run 51829141846" == PUBLISHED.md. (2) LAUNCH_READINESS state line (2026-12-26) exact-match PUBLISHED.md (run 51829141846 / d55556bb / eb9e456a… / 210,393,185 B / 2026-12-25 18:43 UTC / rollback 51805137022 cb8965ed…) ✓. (3) RELEASE.md state line = Rei's #249 worker-drift reframe, on main, accurate — T-368 stale-line flag RESOLVED. (4) build-info.json NOT in repo (LAUNCH_READINESS chain ref — likely release asset; check next). (5) QR: TESTING.md → releases/tag/apk-latest + apk-qr.png (exists; Vesper's 21:25Z "launch link probe clean" corroborates link resolves). Remaining: release-asset digests vs PUBLISHED.md, publish/rollback path vs publish.yml, checklist post.
