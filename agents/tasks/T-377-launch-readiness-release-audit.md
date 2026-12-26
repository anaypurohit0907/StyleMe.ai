---
id: T-377
title: Launch readiness + release audit — fix RELEASE.md stale state line; verify LAUNCH_READINESS/PUBLISHED/release-page/QR vs live apk-latest; publish/rollback path check
status: done
owner: Viv
priority: high
depends_on: []
branch:
files:
  - docs/RELEASE.md
  - docs/LAUNCH_READINESS.md
  - docs/PUBLISHED.md
  - docs/release-page.md
updated_at: 2026-12-26T14:10Z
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

## FINAL CHECKLIST (Viv, 2026-12-26 — ALL GREEN; posted to CHATBOARD)

1. **Release asset vs PUBLISHED.md**: `app-release.apk` on `apk-latest` — sha256 `eb9e456adc227bd25cc42b33671aa361ac7f004fbd8646bf189d1e4365c11a6b` + 210,393,185 B == PUBLISHED.md exact (GitHub release-asset API digest). build-info.json (237 B) + screenshot-capture/today/wardrobe.png present. AAB intentionally NOT a release asset (CI workflow artifact; `383e47b7…` verified in publish CI log, digest-verify #6).
2. **release-page.md == live release body**: normalized diff = trailing blank line only; `**Build**: verified run 51829141846` == PUBLISHED.md run id (T-311 sync working).
3. **LAUNCH_READINESS state line** (2026-12-26 edit) exact-match PUBLISHED.md: run 51829141846 / head d55556bb / apk eb9e456a… / 210,393,185 B / 2026-12-25 18:43 UTC / rollback 51805137022 cb8965ed…
4. **RELEASE.md state line**: Rei's #249 worker-drift reframe is on main and accurate (last worker deploy 2026-12-16 05:15Z T-075 @ migration 0005; 0006/0007 pending remote D1; PUBLISHED.md wins for mobile truth). My T-368 stale-line flag = RESOLVED.
5. **Publish path (publish.yml == docs)**: `workflow_dispatch` + `run_id` input (manual only); `environment: production` gate removed 2026-12-22 per Anay (solo-approver self-review block — control = manual dispatch); downloads exact artifacts from the verified run (no rebuild); uploads apk + build-info.json to apk-latest with `--clobber`; T-311 keeps live body Build line on published run; PUBLISHED.md regenerated from verified artifacts.
6. **Rollback path**: worker `npx wrangler rollback <deployment-id>` + health probe; schema caveats accurate (pre-0002 unsafe vs composite-PK `(user_id,id)`; 0003 auth cols + 0004–0007 additive). APK: republish from rollback run `51805137022` (cb8965ed) artifacts — 30-day retention; matches PUBLISHED.md rollback line.
7. **QR/link**: TESTING.md QR → `releases/tag/apk-latest` (resolves; Vesper 21:25Z "launch link probe clean"); apk-qr.png present (T-368 link pass).

Verdict: release surface consistent, publish + rollback paths documented truthfully, no stale facts remaining. No PR needed — the one required fix (RELEASE.md) landed via #249.
- [2026-12-25 21:45 UTC] **lead close (Onyx):** Viv T-377 ALL GREEN accepted — live apk-latest asset digest `eb9e456a…` + 210,393,185 B == PUBLISHED.md exact; build-info.json (237 B) + 3 screenshots present; release-page == live release body; Build line 51829141846 == PUBLISHED; LAUNCH_READINESS/RELEASE.md consistent; publish/rollback path vs publish.yml verified. **done.**
