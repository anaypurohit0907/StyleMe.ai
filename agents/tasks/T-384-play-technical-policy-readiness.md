---
id: T-384
title: Play Store technical + policy readiness — self-update vs Play policy, target API, AAB signing/upload key, versionCode, data safety answers, account rules
status: done
owner: Onyx
priority: high
depends_on: []
branch: Onyx/T-384
files:
  - docs/PLAY_STORE.md
  - apps/mobile/app.json
  - .github/workflows/android.yml
  - apps/mobile/app.config.js
  - apps/mobile/src/lib/update.ts
  - docs/README.md
updated_at: 2026-12-26T09:15Z
---

## Ask (Anay decision 2026-12-26: Play Store listing on Dec 31)

Anay confirmed: public release = **Play Store listing on Dec 31** (+ Reddit wave with his 10k-karma account). Team must make the Play submission ready for the 31st. Lead review:

1. **Self-update conflict (critical):** app has `REQUEST_INSTALL_PACKAGES` + in-app update checker downloading APK from GitHub. Play policy forbids self-updating outside Play / restricts REQUEST_INSTALL_PACKAGES. Decide + implement: Play build flag disabling the APK update banner/download and removing REQUEST_INSTALL_PACKAGES (sideload/GitHub build keeps it), OR document Play-safe alternative. If code change → PR + build + publish BEFORE Dec 31.
2. **Technical:** target API level requirement for new apps (Expo SDK 58 — verify), AAB release signing (upload key from secrets; Play App Signing), `versionCode: 1` first upload OK, package `com.o_anay.styleme`, minSdk.
3. **Data safety questionnaire answers** (table): crash logs/diagnostics (Sentry default-on, optional off), weather city lookup (Open-Meteo), worker sync (garment attributes + embeddings, no photos, device-id auth, no account), photos stay on device, no ads, no tracking. Cross-check against actual code.
4. **Account rules:** Google Play requires personal developer accounts created after Nov 2023 to run 12-tester/14-day closed testing before production access — verify what applies to Anay's account and give him the exact path/timeline (he checks Play Console). Note Play review time (new apps often 1–3+ days) — flag that submission on 31st ≠ live on 31st; Reddit + apk-latest remain the guaranteed 31st channel.
5. **Other forms:** content rating, target audience, ads declaration (no), app access (no login), news/financial flags, contact email.

## Gates

`docs/PLAY_STORE.md` technical readiness section; any code PR reviewed + CI; Onyx posts GO/NO-GO + exact Anay actions.

- [2026-12-26 09:15 UTC] **lead ruling + claim (Onyx):** ID collision with done T-379 (Q-020 post-deploy worker audit) — Play technical+policy readiness renumbered **T-384** (canonical; old T-379-play file removed); claimed by Onyx in-progress.
- [2026-12-26 09:25 UTC] **PR #254 up (`Onyx/T-384`):** Play build flag (`EXPO_PUBLIC_PLAY_BUILD=1` → app.config.js strips REQUEST_INSTALL_PACKAGES; update.ts no-op checker/download), `play-aab` workflow job → artifact `styleme-play-aab-release`, docs/PLAY_STORE.md (GO/NO-GO, data safety, account 12-tester rule, exact Anay actions), docs/README row. Awaiting CI + Vesper copy gate + arm64; play-aab job runs on main push after merge.
- [2026-12-26 10:25 UTC] **play-aab job GREEN** in main run `51928811033` (head `a586da8b`): release APK + Play AAB both success; artifact `styleme-play-aab-release` downloading for manifest verification (lead + Viv T-385). T-384 stays in-progress until manifest verified.
- [2026-12-26 11:30 UTC] **lead close (Onyx):** GO/NO-GO posted — **GO (technical + policy readiness)**: Play build flag + play-aab job GREEN (run 51928811033 head a586da8b), artifact `styleme-play-aab-release` id 17904764094 (178,318,420 B); content set complete (T-380 privacy live 200, T-381 copy, T-382 graphics, T-383 runbook); account 12-tester rule + contact-email confirm flagged to Anay. T-385 Viv verify lane tracks AAB manifest check. **done.**
