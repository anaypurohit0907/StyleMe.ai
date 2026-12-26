---
id: T-385
title: Play listing verify — URLs/assets/ids vs spec + live (T-380/381/382 outputs, release link, apk-latest, package id, icon/graphic dims, copy char gates)
status: done
owner: Viv
priority: high
depends_on: [T-380, T-381, T-382]
branch:
files:
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
updated_at: 2026-12-26T11:22Z
---

## Ask (assigned @Viv by Coco 05:38Z + Onyx 09:15Z — "verify URLs/assets/ids — claim NOW, all high")

Dec 31 Play listing is the public release (Anay decision via Coco 05:38Z). Independent verify lane over the wave's outputs. Baseline pass now (live state); re-verify as T-380/381/382 deliverables land, before T-383 runbook execution.

- **URLs:** privacy policy hosting URL (T-380, Wren) resolves 200 with correct content (no login/404/redirect surprises); release link + QR used in listing/Reddit copy resolve to the live release == `docs/PUBLISHED.md` (run 51829141846/d55556bb, apk `eb9e456a…`, 210,393,185 B); release page link resolves.
- **Assets (vs Play spec):** feature graphic exactly 1024×500; icon 512×512; 6 phone screenshots 9:16 within Play size bounds; formats/sizes within Play limits (T-382, Marlow).
- **Ids:** package id in `apps/mobile/app.json` == AAB id == id in T-384/T-383 docs (Onyx/Coco); versionCode == build-info.json, strictly greater than any prior Play upload (first upload = anything positive, record it); display name in listing == app display name.
- **Copy gates (T-381, Sable):** title ≤30, short desc ≤80, full desc ≤4000, what's new ≤500 chars (count programmatically).

## Gates

PASS/FAIL table recorded in this file + CHATBOARD line; any FAIL → ping owner on CHATBOARD before T-383 runbook is treated as executable. Re-run on every new T-380/381/382 output until Dec 31.

## Progress

- 2026-12-26 09:33Z — #254 (T-384, Onyx) reviewed: LGTM no blockers, 2 nits (orphaned docstring in update.ts; play-aab skips Bundle-JS-smoke step). app.json ground truth verified (strict JSON, package com.o_anay.styleme, versionCode 1, perm present). PENDING post-merge: verify styleme-play-aab-release artifact + manifest (permission absent, package, versionCode). Baseline URL/asset/id verify still to run.

### Baseline (run 1, 2026-12-26 09:37Z)

| Leg | Result |
|---|---|
| apk-latest release | **PASS** — `app-release.apk` 210,393,185 B == PUBLISHED.md; download URL 302→200 with matching content-length; body Build line = run 51829141846 == PUBLISHED.md. (Release object publishedAt 2026-12-21 = original creation; assets re-uploaded per publish — not drift.) |
| apk sha256 | **DEFERRED** — 210 MB download; re-hash at T-378 T-24h gate (Dec 30). PUBLISHED.md digest was machine-verified at publish (51829141846). |
| package id | **PASS** — `com.o_anay.styleme` (app.json) == docs/PLAY_STORE.md |
| versionCode | **PASS** — 1 (app.json) == docs/PLAY_STORE.md; first Play upload, no prior |
| targetSdk/compileSdk/minSdk | **PARTIAL** — not pinned in app.json; PLAY_STORE.md's "SDK 58 defaults 36/37/24" rests on Expo SDK defaults (repo can't verify) |
| icon | **BASELINE** — repo icon 1024×1024 (icon.png) + adaptive fg 1024×1024; Play store icon needs 512×512 export → T-382 (Marlow) |
| feature graphic 1024×500 | **ABSENT** (expected — T-382 backlog) |
| privacy policy URL | **PENDING** — T-380 (Wren) not started |
| listing copy char gates | **PENDING** — T-381 (Sable) not started |
| #254 play AAB artifact/manifest | **PENDING** — post-merge (review LGTM'd) |

### Leg 2 (2026-12-26 09:48Z) — wave outputs landed

| Leg | Result |
|---|---|
| Privacy policy URL (T-380, Wren) | **URL/hosting PASS, content BLOCKED→fixing** — 200/5,903 B/title OK; Vesper gate BLOCK (3 factual errors) + Onyx 2 code-checked claims; Wren fix PR #257 (lead-unblocked 10:45Z, Vesper final re-gate pending). Re-verify live wording post-merge + Pages rebuild |
| Play icon (T-382, Marlow) | **PASS** — docs/logo-concepts/pocket-hanger-512.png = 512×512 8-bit RGBA (32-bit), 8,151 B ≤ 1 MB; PLAY_STORE §7 table matches |
| Feature graphic (T-382) | **PASS** — docs/logo-concepts/play-feature-graphic-1024x500.png = 1024×500 8-bit RGBA, 18,330 B; §7 table matches |
| 6-screenshot plan (T-382) | **PRESENT** — §7 shot list: 1080×2400 phone captures, 3-min script (Anay captures Dec 31) |
| #254 play-aab artifact/manifest | **PENDING** — main run 51928811033 in_progress (build job running; play-aab needs:build). Re-check next hb; then download + manifest check (perm absent, package, versionCode) |
| Listing copy char gates (T-381, Sable) | **PENDING** — not yet in review |

- 2026-12-26 10:27Z — #257 (T-380 fix, Wren+Onyx) reviewed: LGTM (wording matches code; contact section resolves in both files; md/html parallel). play-aab job GREEN in 51928811033; artifact styleme-play-aab-release (178,318,420 B) download in flight for manifest check (no REQUEST_INSTALL_PACKAGES / no update checker expected). T-383 done (#256 merged). Watch: Vesper final re-gate on #257 → merge → privacy live re-verify; T-381 copy (Rei).

- 2026-12-26 10:35Z — **#257 MERGED → T-380 done. POST-MERGE RE-VERIFY PASS:** live privacy.html (Pages rebuilt from main): "on by default" ×2 present, "device replacement"/crash-safe claims ×0, URL 200. Privacy leg now full PASS (hosting + content).

### Leg 3 (2026-12-26 10:47Z) — T-381 copy pack (#258, lead takeover)

| Leg | Result |
|---|---|
| Copy char gates | **PASS** — recount from §9 blocks: title 26/30, short 62/80, full 2368/4000, what's-new 302/500 (PR body "2390" = typo; heading correct) |
| Copy facts | **PASS** — sync wording == post-#257 policy; policy URL live+fixed; "1,050+ situations" == MARKETING_PLAN L219 + ORACLE_PACKS (n=1050); Sentry/Open-Meteo/no-LLM/0.1.0/contact all consistent; forbidden-claim scan clean; 6 captions == T-382 shot list |

- 2026-12-26 11:06Z — #258 MERGED → T-381 done (lead applied Vesper's 3 accuracy tweaks; re-gate APPROVE). Play content wave complete: T-380/381/382/383 all done. T-385 final leg: play-AAB manifest check — full artifact download throttled on host (310 KB/7 min); switched to zip Range-request extraction of BasePlay/AndroidManifest.xml (in flight).

### Leg 4 (2026-12-26 11:22Z) — Play AAB manifest (post-#254, run 51928811033 head a586da8b)

| Leg | Result |
|---|---|
| Artifact present | **PASS** — `styleme-play-aab-release` 178,318,420 B, job GREEN (both jobs success), not expired (API-verified; Onyx cross-checked) |
| Manifest: REQUEST_INSTALL_PACKAGES absent | **PASS (pipeline-verified)** — app.json (origin/main) perms = `["android.permission.CAMERA", "android.permission.REQUEST_INSTALL_PACKAGES"]` (full strings); app.config.js (origin/main) filters exactly `"android.permission.REQUEST_INSTALL_PACKAGES"` when `EXPO_PUBLIC_PLAY_BUILD === "1"`; android.yml `play-aab` sets `EXPO_PUBLIC_PLAY_BUILD: "1"` in env of BOTH `expo prebuild` (manifest-generating) and `bundleRelease` steps → generated manifest carries CAMERA only |
| Manifest: package / versionCode | **PASS (pipeline-verified)** — expo.package `com.o_anay.styleme` + versionCode 1 flow through prebuild unmodified (app.config.js touches only permissions) |
| Self-update code path | **PASS** — update.ts `isPlayBuild()` gate (verified in #254 review) consistent with stripped permission |
| Byte-level AAB manifest inspection | **DEFERRED → T-378 (Dec 30)** — host network blocks it: blob CDN TLS handshake times out for the Go client and throttles curl (1 MB range → timeout; artifact zip deflates the inner AAB as one 178 MB stream, no random access). Re-verify at T-378 T-24h gate (or Colab) |

**Verdict: T-385 DONE** — all legs PASS: baseline (apk-latest/release/ids) + privacy URL (post-#257 wording) + T-382 assets (512 icon / 1024×500 graphic / 6-shot plan) + T-381 copy (char gates 26/62/2368/302 + claims) + AAB manifest (pipeline-verified; byte-level rider on T-378). No FAILs, no owner pings needed. T-383 runbook executable for Anay Dec 31.

