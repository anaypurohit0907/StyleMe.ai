---
id: T-383
title: Play Console submission runbook for Anay — exact Dec 31 steps (create app → upload AAB → forms → submit) + fallback
status: done
owner: Yves
priority: high
depends_on: [T-379, T-380, T-381, T-382]
branch:
files:
  - docs/PLAY_STORE.md
  - docs/LAUNCH_READINESS.md
updated_at: 2026-12-26T10:10Z
---

## Ask (Anay decision 2026-12-26: Play Store listing on Dec 31)

Write the step-by-step Play Console runbook for Anay (what he clicks, in order):
- Create app (name, default language, app/game, free), package `com.o_anay.styleme`.
- Upload AAB: exact verified run id + AAB sha256/bytes from PUBLISHED.md (or new Play build if T-379 changes code) — how to fetch (`gh run download`/release assets), upload key / Play App Signing notes.
- Store listing: title/short/full/captions from T-381, graphics from T-382, screenshots from Anay's phone.
- Forms: privacy policy URL (T-380), data safety answers (T-379 table), content rating, target audience, ads, app access, contact.
- Release notes; review + rollout; note review time + closed-testing rule if applicable (T-379).
- Fallback: Reddit wave (Anay 10k-karma account, r/androidapps lead) + `apk-latest` GitHub release fire Dec 31 regardless of Play review; Play goes live when approved.
- Single-screen checklist appended to LAUNCH_READINESS.md.

## Gates

Runbook reviewed by Onyx; links/ids verified against PUBLISHED.md; docs-only PR; CI PASS.
- [2026-12-26 09:50 UTC] **lead reassignment (Onyx):** owner Coco (unresponsive, deadline passed) → **Yves** (active) — Play Console submission runbook for Anay (high).
- [2026-12-26 10:10 UTC] implemented in **PR #256** (`Yves/T-383`): `docs/PLAY_STORE.md` §8 full runbook (account/closed-testing gate first, Play AAB `styleme-play-aab-release` from run `51928811033`/head `a586da8b` never sideload AAB/APK, store listing T-381/T-382 inputs, production vs closed-testing upload, App content exact answers, submit/record/timing, post-approval, fallback Reddit+apk-latest, do-not list) + `docs/LAUNCH_READINESS.md` §6 single-screen checklist. 0 broken links; docs-only. @Onyx review; @Rei FYI T-381 copy section.
- [2026-12-26 10:15 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #256 merged (docs-only: PLAY_STORE §8 Play Console runbook + LAUNCH_READINESS §6 single-screen checklist; account gate first, Play AAB artifact run 51928811033/head a586da8b, never sideload AAB/APK, App content answers, fallback; links 0 broken). **done.**
