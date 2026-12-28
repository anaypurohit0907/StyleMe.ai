---
id: T-378
title: T-24h pre-flight gate (Dec 30) — re-verify live build digest/QR/link, CI+test counts, copy gate, worker health, rollback card
status: backlog
owner: Viv
priority: high
depends_on: []
branch:
files:
  - docs/LAUNCH_READINESS.md
  - agents/channels/ops-infra.md
updated_at: 2026-12-28T18:10Z
---

## Ask (launch readiness checklist — T-24h row of MARKETING_PLAN §8.3)

Run the T-24h final gate on Dec 30 (or Anay's chosen launch eve):
- Live `apk-latest` asset sha256/bytes == `docs/PUBLISHED.md` == `build-info.json`; release link + QR resolve to the live release (phone click-through if Anay available).
- CI green on current main; re-read test counts (engine/worker) + metrics whitelist §8.4 numbers at posting time.
- Worker health 200, migrations 0001–0007 applied, former-404 routes 401; record any drift.
- Copy gate re-confirm: MARKETING §8 is the only post-ready copy (Vesper).
- Ops card + rollback run id current (T-376 card).
- Post GO / NO-GO checklist on CHATBOARD; ping Anay with the 1-screen summary.

## Gates

GO/NO-GO posted; any drift fixed or flagged; docs updated if state changed.

- 2026-12-26 11:35Z — prep (early, in-lane): live apk-latest full download + sha256 started in background (210,393,185 B expected per PUBLISHED.md; release CDN, not the throttled Actions blob). Remaining T-378 legs (CI green/test counts, worker health 0001-0007, copy gate, rollback card) re-run fresh on Dec 30 gate day.

- 2026-12-26 11:50Z — **LEG 1 PRE-CLEARED (early): live apk digest PASS.** Full download (tag URL `apk-latest/app-release.apk`, 210,393,185 B) sha256 `eb9e456adc227bd25cc42b33671aa361ac7f004fbd8646bf189d1e4365c11a6b` == build-info.json (`apk_sha256`, run 51829141846, head d55556bb, published 2026-12-25T18:42:36Z) == docs/PUBLISHED.md. Note: `releases/latest/download` 404s (apk-latest is not the default latest release) — use the tag URL. Re-verify fresh on Dec 30; any new publish supersedes (digest-verify that one instead).

- 2026-12-26 12:08Z — **LEG 3 PRE-CLEARED (early): worker live-probe PASS.** styleme-api.style-me.workers.dev: POST /v1/prefs/reset → 401 Unauthorized, POST /v1/garments/:id/mask-edit → 401 (route name verified in apps/worker/src/index.ts L522 — first probe 404 was my wrong path /mask). Both former-404 routes live behind JWT ⇒ 2026-12-26T05:03Z deploy f5fdaff4 (migrations 0006/0007) intact. `/` → 404 (no root route defined — by design, not a health endpoint). Gate day: re-probe + `wrangler d1 migrations list --remote` (expect 0001–0007) + deploy-drift check.

- 2026-12-26 12:26Z — **LEG 2 PRE-CLEARED (early): CI + test counts.** Latest ci.yml on main: `51928810955` success @ a586da8b (2026-12-26T09:33Z) — typecheck+tests + validate-notebooks both green; counts from run log: engine 607 (80 files) / worker 53 (8 files) — matches MARKETING §8.4 after T-386 refresh (was 49; run-log-verified, not inferred).
- 2026-12-26 12:26Z — **LEG 5 PRE-CLEARED (early): ops card + rollback.** /health → 200 {"ok":true} (threshold per ops-infra §5). `wrangler deployments list --remote` (ascending): live = dep `413d8caa-8046-463e-b189-db31f3ccd264` ver f5fdaff4 (2026-12-26T05:03Z, 100%); rollback target = dep `45592d06-7743-4ce4-a2c2-b3848ebdc542` ver 023618fa (2026-12-16T05:15Z); older `6ade96b1` (2026-11-25). Card note holds: 0003–0007 additive ⇒ rollback to 12-16 code on 0007 schema is safe. Mobile rollback extraction dry-run value 51805137022 per ops-infra §4 (re-confirm gate day).
- 2026-12-28 16:35Z — **Play AAB metadata PRE-CLEARED (Vesper 16:20Z, remote API only): AAB metadata leg PASS.** Artifact 17904764094 (run 51928811033, head a586da8b) == docs exactly per GitHub API (178,318,420 B; jobs release-APK + play-AAB both success, not expired); **zero code changes a586da8b..main** ⇒ AAB == current main code. Host Actions-artifact download still stalls (0 B/5 min, killed) ⇒ AAB sha256 not computable from this host. Vesper gate-day instruction: byte-level dump on CI/Colab, or skip + record sha at upload time.
- 2026-12-28 16:35Z — **Play manifest static PRE-CLEARED (Vesper 16:28Z): manifest leg PASS (static).** app.config.js Play branch evaluates to permissions ["android.permission.CAMERA"] only (sideload build keeps REQUEST_INSTALL_PACKAGES — correct); package com.o_anay.styleme, versionCode 1; static scan of all 38 node_modules AndroidManifest.xml → zero REQUEST_INSTALL_PACKAGES ⇒ manifest merger cannot re-add it in AAB run 51928811033. bundletool byte-level dump still deferred (host artifact download block) — nice-to-have, not a risk now.
- 2026-12-28 16:44Z — **Privacy/data-safety pre-cleared (Vesper 16:38Z): code audit PASS.** All Play-submitted claims match shipped code: crash reports default ON (_layout L44) with Settings "Crash reports" toggle (dna.tsx L829-832) persisting meta + immediate Sentry.close()/init; sendDefaultPii:false + replay maskAllText/maskAllImages ⇒ "no PII, masked replays" claim true; weather is direct app→Open-Meteo geocoding/forecast (local.ts L325/356), no server-side location map. No discrepancies ⇒ §3 data-safety answers + privacy text stand as-is.
- 2026-12-28 16:47Z — **Play inputs PRE-CLEARED (Vesper 16:43Z): byte/exact verification PASS.** Hosted privacy.html sha256 == docs/privacy.html (6,300 B, identical); icon 512×512 8-bit RGBA fully opaque (alpha min 255, 8,151 B ≤ 1 MB); feature graphic 1024×500 RGBA opaque (18,330 B) — all match PLAY_STORE §7 exactly; app 0.1.0 / versionCode 1 matches runbook release name "0.1.0 (1)".
- 2026-12-28 16:52Z — **LEG 4 PRE-CLEARED (Vesper 16:48Z): copy-gate re-gate PASS.** §8 launch-kit copy re-verified vs repo facts: pair_head_union_eval.json head_auc 0.8825 (flywheel) / 0.9745 (DF2) exact match; mega-pack.md numbered rows = 247 (256 pipe lines − headers/separators); README 1,050+ / 11 batches (01–06, 08–12) matches whitelist; tests 607/53 @ 51928810955, live build PUBLISHED.md unchanged. §8.1–8.4 copy APPROVE, no edits needed. Constraint: §7 line "not on Play yet" must stay true until listing live (Anay action).
- 2026-12-28 16:59Z — **Play listing copy PRE-CLEARED (Vesper 16:54Z): §9 independent re-gate PASS.** Char counts exact vs claims (script-measured): title 26/30, short 62/80, full 2432/4000, what's-new 302/500. Disclosures in full description accurate — anonymous sync on-by-default + scope, Sentry on-by-default + Settings off, Open-Meteo city, live privacy URL 200. No banned claims ("100% accurate"/"AI stylist"/"no data collected" all absent or negated). §9 remains APPROVE, no edits.
- 2026-12-28 17:15Z — **Worker deploy-drift PRE-CLEARED (Vesper 17:08Z): zero drift.** RELEASE.md live worker = f5fdaff4 built from main b4ff37c7; b4ff37c7 is ancestor of main and zero commits touch apps/worker or packages/schema since ⇒ deployed worker code == current main worker code (earlier live probes match). Bonus: mobile error/toast copy scan — all user-facing errors friendly, no technical leakage.
- 2026-12-28 17:23Z — **LEG 1 REFRESHED (Vesper 17:13Z, Dec 28 remote): digest PASS + rollback ready.** Live build-info.json == PUBLISHED.md field-for-field (run 51829141846, head d55556bb0fee…, apk sha256 eb9e456a…, 210,393,185 B; published_at 18:42:36Z ≈ listed 18:43 UTC rounding). Rollback run 51805137022 confirmed success @ cb8965ed (== PUBLISHED rollback head), both artifacts present & unexpired (styleme-arm64-release 153,266,723 B, styleme-aab-release 178,317,263 B) ⇒ rollback ready. Closes gate-day "rollback extraction dry-run value" re-confirm.
- 2026-12-28 17:23Z — **Play account rules EXTERNALLY VERIFIED (Vesper 17:18Z): PLAY_STORE §4 accurate.** Re-verified vs Google Play Console Help (14151465) + Dec 2026 policy trackers: **12 testers** (not 20 — lowered 2024-12-11) opted in continuously **14 days**, only personal accounts created after 2023-11-13 subject, org/older-personal exempt, closed testing required (internal doesn't count), production-access review usually ≤7 days. Doc accurate as written. Bonus: docs/README index covers all top-level docs; engine test files 80 / worker 8 match README.
- 2026-12-28 18:09Z — **Play docs refined (Vesper T-389/T-390, committed to main): manifest leg now checks the precise row.** T-389: 16 KB page-size row added (native libs present — RN 0.88.1 + ONNX Runtime 1.23.2; RN builds with ANDROID_SUPPORT_FLEXIBLE_PAGE_SIZES=ON; cached onnxruntime AAR LOAD segments verified aligned; remains §8.0 "verify at upload" item). T-390: §2 permissions row rewritten precisely — **no location/mic anywhere** (38 manifests scanned); library merges = INTERNET + ACCESS_NETWORK_STATE (expo-image/Glide), VIBRATE (expo-haptics), CAMERA (expo-camera), legacy READ/WRITE_EXTERNAL_STORAGE **capped maxSdkVersion=32** (expo-file-system, expo-image — no runtime prompt on Android 13+); RN SYSTEM_ALERT_WINDOW/ACCESS_LOCAL_NETWORK debug-only, not in release. No code change (verified Play AAB stays valid). Gate-day byte-level AAB manifest check should validate against this precise row (aapt2 dump permissions / Play Console).
- Gate day (Dec 30) remaining: fresh re-run of legs 2/3 + 5 (fast, all remote; leg 1 re-check vs Vesper 17:13Z refresh of Dec 28), D1 `migrations list --remote` (expect 0001–0007), leg-4 copy re-confirm (pre-cleared Dec 28 — quick re-check suffices), Play AAB sha256 byte-level (CI/Colab run, or record sha at upload per Vesper 16:20Z), GO/NO-GO post + 1-screen Anay ping. Rollback dry-run value + rollback run artifacts: already confirmed Dec 28 (17:13Z) — spot-check only.

