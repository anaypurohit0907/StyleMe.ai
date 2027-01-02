# Google Play Store readiness — technical + policy (T-384)

Anay decision 2026-12-26: **public release = Play Store listing on Dec 31**
(plus the Reddit wave from his 10k-karma account and the existing `apk-latest`
sideload channel). This file is the technical + policy readiness record and
the GO/NO-GO checklist. Deploy/publish remains Anay-gated.

_Status 2027-01-02: the planned Dec 31 window passed during a Dec 29–Jan 2
automation gap. T-378 was re-run on the unchanged live state and **GO was
reaffirmed** (fresh legs 1–5 PASS). Execution — Play upload/submission and the
Reddit wave — is still Anay-pending (Q-021); this runbook remains current._

## 0. TL;DR — GO/NO-GO

**GO/NO-GO posted 2026-12-26 11:30 UTC: GO (technical + policy readiness); re-gated 2027-01-02 (T-378 fresh legs 1–5 PASS on unchanged live state — GO reaffirmed; launch execution still Anay-gated, Q-021).** Play AAB artifact
`styleme-play-aab-release` id `17904764094` (178,318,420 B) from green main run
`51928811033` (head `a586da8b`; release APK + Play AAB jobs both success) was the
submission candidate — **UPLOAD HOLD per T-417**: byte-level audit of this artifact
found unexpected merged permissions (`RECORD_AUDIO`, `SYSTEM_ALERT_WINDOW`,
`USE_BIOMETRIC`, `USE_FINGERPRINT`) and one 4 KB-aligned native lib
(`libonnxruntimejsihelper.so`). **Both fixed and merged** — #262
(`59ae8941`) `blockedPermissions` + image-picker `microphonePermission:false`;
#263 (`7a2caa2f`) ORT JSI CMake 16 KB patch. Verified on build artifacts
(permissions clean in Play flavor; 38/38 libs `0x4000` on #263 build); the
combined main rebuild run `53303213078` Play AAB is being audited before the
HOLD lifts. `REQUEST_INSTALL_PACKAGES` confirmed absent. Content set complete: privacy policy live at
https://anaypurohit0907.github.io/StyleMe.ai/privacy.html (200), listing copy
§9, graphics §7, submission runbook §8. **Open item for Anay:** confirm the
Play Console contact email (`ap1851@srmist.edu.in` currently used in policy)
and check the account type/creation-date rule below before uploading.

- **Technical readiness: GO on code; current artifact on HOLD (T-417)** — `play-aab` job green on main run
  `51928811033` (head `a586da8b`, both jobs success; **zero app/package
  changes since `a586da8b`** — only later `.github` edits: `publish.yml`
  aab-latest relabel, `testlab.yml` debug capture, neither touches the Play
  AAB). The Play artifact is the `styleme-play-aab-release` CI
  artifact (signed `.aab`, Play-safe: no `REQUEST_INSTALL_PACKAGES`, update
  checker disabled). **Do NOT upload the sideload AAB/APK from `apk-latest`,
  `aab-latest`, or the sideload `styleme-aab-release` artifact.**
- **Policy/technical blockers: none in the app.** The one schedule risk is
  **Google's account rule** (below): a personal Play Console account created
  after 2023-11-13 must run a closed test with 12 testers opted in for 14
  continuous days before it can apply for production. **Anay must check his
  Play Console account type/creation date** — if it applies, production on
  Dec 31 is not possible; the Dec 31 launch then runs on `apk-latest` +
  Reddit and the Play listing follows after the closed test.
- **Submission ≠ live.** New-app review commonly takes 1–3+ days (sometimes
  longer). Submitting on Dec 31 may not be live on Dec 31; the guaranteed
  Dec 31 channel remains `apk-latest` + Reddit.
- Required before submission: **privacy policy public URL** (T-380), listing
  copy (T-381), graphics/screenshots (T-382), and the submission runbook
  (T-383).

## 1. Self-update conflict with Play policy — RESOLVED in code

**Problem:** the sideload build has `android.permission.REQUEST_INSTALL_PACKAGES`
and an in-app updater (`apps/mobile/src/lib/update.ts`) that downloads the next
APK from GitHub `apk-latest` and hands it to Android's package installer. Play
policy forbids apps from updating themselves outside Play and restricts
`REQUEST_INSTALL_PACKAGES`; an AAB carrying this would be a policy rejection
risk.

**Solution (this PR): one build flag, two build variants.**

| Variant | Trigger | Permission | Update checker |
|---|---|---|---|
| Sideload / GitHub `apk-latest` (unchanged) | default build | `CAMERA` + `REQUEST_INSTALL_PACKAGES` | T-284 GitHub APK checker ON |
| **Play AAB** | `EXPO_PUBLIC_PLAY_BUILD=1` | `CAMERA` only | disabled (no check, no preview, no download/install) |

- `apps/mobile/app.config.js` loads `app.json` and, when
  `EXPO_PUBLIC_PLAY_BUILD=1`, strips `android.permission.REQUEST_INSTALL_PACKAGES`
  from `expo.android.permissions` at prebuild time.
- `apps/mobile/src/lib/update.ts` exports `isPlayBuild()`; `checkForUpdate`,
  `initUpdateCheck`, `previewUpdate`, and `downloadAndInstall` are no-ops in a
  Play build. The GitHub release API is never called; no installer intent is
  ever fired.
- `.github/workflows/android.yml` adds job **`play-aab`** (`needs: build`,
  skipped on PRs): runs `expo prebuild` + `bundleRelease` with
  `EXPO_PUBLIC_PLAY_BUILD=1` and uploads artifact **`styleme-play-aab-release`**.
  The existing `build` job still produces the sideload APK/AAB for
  `apk-latest` and is unchanged.

**Verification after merge:** `play-aab` job green on the main push run; download
the `styleme-play-aab-release` artifact; confirm the Play AAB manifest has no
`REQUEST_INSTALL_PACKAGES` (e.g. `bundletool dump manifest --aab ...` or
`aapt2 dump permissions` on generated APKs) and that the bundled JS contains no
GitHub release fetch path for update. Sideload `apk-latest` behavior unchanged.

## 2. Technical readiness

| Item | Value / status | Notes |
|---|---|---|
| Package name | `com.o_anay.styleme` | permanent; matches `app.json` |
| Version name | `0.1.0` | `app.json` |
| Version code | `1` | valid for first upload; **increment for every later Play upload** |
| targetSdk | **36 (Android 16)** | Expo SDK 58 default (`expo-modules-autolinking` defaults: compileSdk 37, targetSdk 36, minSdk 24). **Google Play requires API 36 for new apps since 2026-08-31** — satisfied |
| compileSdk | 37 | Expo SDK 58 default |
| minSdk | 24 (Android 7.0) | Expo SDK 58 default |
| ABI | arm64-v8a | `-PreactNativeArchitectures=arm64-v8a`; Play accepts arm64 (64-bit required) |
| Format | Android App Bundle (`.aab`) | `styleme-play-aab-release` artifact; signed |
| Signing | CI release keystore from GitHub secrets (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`) via `apps/mobile/scripts/configure-signing.py` | Enroll in **Play App Signing** at first upload (default); the CI key becomes the upload key — keep the keystore + passwords safe; losing it requires a Play upload-key reset |
| Permissions | **FIXED (#262 `59ae8941`, T-417); final rebuild audit pending** — old AAB `17904764094` merged `RECORD_AUDIO` (expo-image-picker default), `SYSTEM_ALERT_WINDOW` (Expo base template), `USE_BIOMETRIC` + `USE_FINGERPRINT` (androidx.biometric). Fix = `android.blockedPermissions` ×4 + image-picker `microphonePermission:false`. Verified at artifact level: PR #262 sideload AAB (run `53300158203`) and Play-flavor AAB (run `53300510374` artifact `18467972064`) list only `CAMERA`, `INTERNET`, `READ`/`WRITE_EXTERNAL_STORAGE` (maxSdk 32), `VIBRATE`, `ACCESS_NETWORK_STATE`, `DYNAMIC_RECEIVER` (Play) — no unwanted perms; **`REQUEST_INSTALL_PACKAGES` absent**; no location |
| Package/version mismatch | None | Sideload APK and Play AAB share package `com.o_anay.styleme`; installs from Play cannot coexist as a separate app with sideload builds (same package — testers moving from sideload to Play should uninstall the sideload APK first) |
| Native/JS build identity | `EXPO_PUBLIC_BUILD_RUN_ID` / `EXPO_PUBLIC_BUILD_SHA` set in CI | Play build carries the same build stamps; update banner stays off |
| 16 KB page size | **FIXED (#263 `7a2caa2f`, T-418); final rebuild audit pending** — old AAB: 37/38 libs `0x4000`, `libonnxruntimejsihelper.so` (ORT 1.23.2) was `0x1000`. Fix: `scripts/patch-ort-16kb.py` appends `target_link_options(onnxruntimejsihelper PRIVATE "-Wl,-z,max-page-size=16384")` in both CI builds. Verified: PR #263 build `53301257321` → **38/38 libs `0x4000`** incl jsihelper. Confirm same on final merged AAB before upload |

## 3. Data safety questionnaire — answers grounded in code

Cross-checked against `apps/mobile/src` (local DB, sync queue, Sentry, weather
lookup) and the worker (`apps/worker/src`). **Photos never leave the phone**
(R2 disabled by design; worker stores attributes/embeddings/masks, never photo
pixels).

| Play Data safety item | Answer | Evidence / notes |
|---|---|---|
| **Photos or videos** | **Not collected / not shared** | Camera/gallery images are processed on-device (u2netp cutout + ONNX probes); cutouts/photos live in app-private storage; `/v1/photos` is R2-disabled 503; `photo_ref` is local |
| **Health & fitness** | Not collected | none |
| **Financial info / Purchases** | Not collected | app is free; no purchases/ads/affiliate |
| **Location (approximate/precise)** | **Not collected** | User types a city (or coordinates) for weather; sent to Open-Meteo geocoding/forecast API for the lookup, not stored by StyleMe. No device GPS permission |
| **Personal info (name/email/phone/address)** | Not collected | No account/login; device-scoped random id only |
| **Device or other IDs** | **Collected** — app functionality (auth/tenant isolation) | Random per-install id generated locally (`newDeviceId` → `meta.deviceId`), doubles as worker user id; no advertising id, no cross-app tracking; encrypted in transit (HTTPS); not shared with third parties; not used for ads |
| **App activity / Other user content** | **Collected** — app functionality + personalization | Wardrobe attributes (category/colors/formality/fabric/embeddings), learned preference state, learn events (suggested/picked outfit ids + occasion/mood/weather context), wear/laundry events, mask-correction data (probability grid + edited binary mask, no photo pixels). Synced best-effort to the StyleMe worker D1 (HTTPS, tenant-scoped); onboarding vibe/wardrobe-size stays on-device only (never transmitted); never sold/shared; app works offline without sync |
| **Crash logs / Diagnostics** | **Collected** — app functionality / diagnostics; **user can turn off in Settings** | Sentry (`@sentry/react-native`), default ON, explicit toggle in Settings (`crashReports` meta `"off"` → `Sentry.close()`); `sendDefaultPii: false`, replay masks all text+images, 10% traces sample. No analytics SDK |
| **Data shared with third parties** | **No data sold/shared for advertising**; service providers: Sentry (crash diagnostics, EU region DSN), Open-Meteo (weather city lookup), Cloudflare (worker/D1 hosting) | Disclose Sentry + Open-Meteo in the privacy policy (T-380). No ads, no trackers, no data brokers |
| **Data encrypted in transit** | Yes | HTTPS for worker, GitHub, Open-Meteo, Sentry |
| **Data deletion request** | No account; user can reset learned taste (prefs reset) / clear app data; privacy policy must give a deletion/contact path | Server rows are keyed by pseudonymous device id; provide contact email in privacy policy for deletion requests |
| **Ads / tracking** | **No ads, no tracking** | No ad SDK, no analytics SDK, no IDFA/GAID |
| **Children / target audience** | **Not designed for children** — target 18+ (or 13+ at minimum; confirm in Play Console) | no child-directed features |
| **App access** | **All functionality available without login** | no account wall; no credentials needed for review |
| **News / financial / health apps** | No | none of the special declarations apply |
| **Content rating** | Questionnaire: no violence, sexual content, profanity, drugs, gambling, UGC sharing/social | photos are private on-device; no public content sharing → likely Everyone / PEGI 3 or Teen; complete IARC questionnaire in Console |
| **Contact email** | Anay's Play Console developer email | shown on listing |

**Privacy policy URL:** required by Play; owned by T-380 (public hosted
`docs/PRIVACY_POLICY.md`). Paste the final URL in Play Console → App content →
Privacy policy.

## 4. Account rules + timeline (CRITICAL — Anay must verify)

Google Play **App testing requirements for new personal developer accounts**
(Play Console Help 14151465, checked 2026-12-26):

- **Personal** developer accounts **created after 2023-11-13** must run a
  **closed test** with **at least 12 testers opted in continuously for at least
  14 days** before they can **apply for production access** (Production and
  Pre-registration stay locked until then). Testers must be opted in at the
  moment of applying; anyone who opts out and back in restarts their 14-day
  count. After applying, Google reviews the production-access application
  (usually **7 days or less**, occasionally longer).
- **Organization** accounts and **personal accounts created on/before
  2023-11-13** are **not** subject to the 12-tester/14-day rule.
- New personal accounts also need identity verification and device verification
  via the Play Console mobile app before publishing.

**Exact path / timeline:**

1. **Anay checks Play Console → account type + creation date** (and whether the
   account is personal vs organization).
2. **If exempt** (org or personal created ≤ 2023-11-13): upload the Play AAB to
   a production release on Dec 31 → complete App content forms → submit for
   review. Review commonly 1–3+ days; may go live after Dec 31. Dec 31 launch
   proceeds on `apk-latest` + Reddit regardless.
3. **If covered by the rule** (personal created after 2023-11-13): production
   access cannot be granted by Dec 31. Path: upload the Play AAB to a **closed
   testing** track now (testers install via opt-in link; internal testing does
   **not** count) → recruit **12 testers** and keep them opted in for **14
   continuous days** → apply for production access → wait for Google review →
   production listing live after that. **Dec 31 launch runs on `apk-latest` +
   Reddit**, with Play listing announced when production opens. Do not promise
   Play availability on Dec 31 if this applies.

## 5. Exact Anay actions (Play Console)

1. Confirm account type/creation date + identity/device verification (§4).
2. Create the app in Play Console: name `StyleMe`, default language English,
   app = free, package `com.o_anay.styleme`.
3. Upload **`styleme-play-aab-release`** artifact from the latest green
   `Android APK` workflow run (`play-aab` job) to the appropriate track
   (production if exempt; closed testing if covered by the 12-tester rule).
   Confirm Play App Signing enrollment with the CI upload key.
4. App content forms: Privacy policy URL (T-380), Ads = No, App access = all
   functionality without login, Content rating questionnaire (no to all
   content categories), Target audience (18+ / not children), Data safety
   answers from §3, News/Financial/Health = No.
5. Store listing: copy from T-381, graphics/screenshots from T-382, runbook
   from T-383.
6. Submit for review; record submission date + track; monitor email/Play
   Console for review result. Keep `apk-latest` + Reddit as the Dec 31 channel.

## 6. Fallback

If the Play listing is blocked (account rule, review delay, missing privacy
policy URL, or any policy rejection), the public Dec 31 launch still proceeds
on **`apk-latest` (wave-12 `d55556bb`, verified)** + the **Reddit wave** +
friends-first install link; Play submission can be completed afterward without
blocking the launch. No app code changes are needed for the fallback.

## 7. Graphics + screenshots (T-382)

### Asset paths (in repo, dimension-verified)

| Asset | Path | Spec | Status |
|---|---|---|---|
| App icon | `docs/logo-concepts/pocket-hanger-512.png` | 512×512, **32-bit RGBA PNG**, ≤1 MB (8,151 B) | ✅ Play-compliant (re-exported RGBA from `pocket-hanger.svg`, brand source of truth) |
| Feature graphic | `docs/logo-concepts/play-feature-graphic-1024x500.png` | **1024×500**, 32-bit RGBA PNG (18,330 B) | ✅ Pocket Hanger mark + "Your clothes, your rules." on `#F7F2E8` (per MARKETING §4); no stock phones, no clipping |

Both rendered from `docs/logo-concepts/pocket-hanger.svg` (rust `#B4552D` pocket, cream `#F7F2E8` stitches, charcoal `#2B2825` hook) on the cream field.

### Screenshot shot list (6, phone — Anay captures from the live build)

Play screenshots: **1080×2400 portrait** (or higher, ≤8 MB each, PNG/JPG). Open each screen on the phone and take the native screenshot (Power + Volume Down). 3-minute script:

1. **Today picks** — Today tab with a top-3 on screen (morning light, one clean outfit highlighted). Reuse check: `screenshot-today.png` on `apk-latest` is current (T-293 wave) — reuse if unchanged, else re-capture.
2. **Why panel** — tap a pick → the reason lines visible ("why" panel is the differentiator — the hero shot).
3. **Capture / review card** — camera pointed at a garment, review card with inline tag editors visible (no face, no clutter background).
4. **Adjust cutout** — the mask editor mid-edit with the crop border visible.
5. **Wardrobe grid** — the full grid with several garments (statuses visible).
6. **Style DNA** — the DNA tab (chips/profile visible).

Captions for the console (from T-381 copy pack, gated): one line per shot describing the outcome, not the feature list. No device bezels (Play renders its own frame).

### Capture script (give to Anay — 3 minutes)

1. Phone on the live build (`apk-latest`, wave-12) → open StyleMe.
2. Today: pick appears → screenshot 1. Tap the pick → why panel → screenshot 2.
3. Capture tab → point at a garment (clutter-free background) → review card → screenshot 3 → "Adjust cutout" → screenshot 4.
4. Wardrobe tab → scroll to a full grid → screenshot 5.
5. DNA tab → screenshot 6.
6. Transfer the 6 files; crop to 1080×2400 if the phone captures larger (no UI chrome outside the app in frame).

## 8. Play Console submission runbook (T-383) — exact Dec 31 clicks

Audience: Anay. Do the steps in order (~20–30 min once the inputs are ready).
Publishing is Anay-gated; this runbook is the click path, not authorization to
skip review.

### 8.0 Before opening Play Console — 5-minute gate

1. **Account check (do this first, §4):** Play Console → account type + creation
   date. **Personal account created after 2023-11-13** → production is blocked
   until a closed test with **12 testers opted in continuously for 14 days**
   + production-access review. If covered: follow the **closed-testing path**
   (§8.3B) now and run the public launch on `apk-latest` + Reddit (§8.7); do
   not promise Play availability on the launch date. **Organization account or
   personal account created ≤ 2023-11-13** → production path (§8.3A).
2. **Identity + device verification** complete in Play Console (mobile app).
3. **Inputs ready:**
   - **Play AAB (the only valid upload) — HOLD until merged rebuild `53303213078` audited (T-417/T-418 fixes merged):** artifact
     **`styleme-play-aab-release`** from the main `Android APK` workflow run
     **`51928811033`** (head `a586da8b`,
     T-384 Play build flag merge; confirm run + `play-aab` job green; if a newer
     main run exists, use the latest green main Android run with `play-aab`
     green). Fetch + verify:
     ```bash
     gh run download 51928811033 -n styleme-play-aab-release -D /tmp/styleme-play-aab
     ls -l /tmp/styleme-play-aab/            # app-release.aab
     shasum -a 256 /tmp/styleme-play-aab/app-release.aab
     wc -c < /tmp/styleme-play-aab/app-release.aab
     ```
     **Artifact retention:** this artifact was created 2026-12-26 and expires
     **2027-01-25 09:59 UTC** (`expires_at` in the GitHub artifact API).
     **Durable archive (T-416/T-417, 2027-01-02):** release **`play-aab-2027-01-02`**
     holds the FINAL Play-valid AAB (post T-417 perms fix + T-418 16 KB fix):
     `app-release.aab` 178,954,817 B sha256
     `3b29657f0c5a4b10d06eff5de0155e4cff16707d2b933602a9a7dab9aef7b815`
     (artifact 18467699664, run 53303213078, head 7a2caa2f; manifest clean,
     38/38 libs `0x4000`). The earlier `play-aab-2026-12-26` release was
     deleted (bad artifact). If the Actions artifact has expired, use the
     release asset (verify sha256) or re-run the `Android APK` workflow on
     current main and use the fresh `styleme-play-aab-release` from the green
     `play-aab` job; the steps above apply unchanged. Record the AAB sha256 + bytes from your local download
     (at upload). T-385 verified the pipeline statically (Play build flag
     strips `REQUEST_INSTALL_PACKAGES`; `play-aab` job green); the byte-level
     digest + manifest dump happen at upload (this host's Actions artifact
     download blocks) — confirm no `REQUEST_INSTALL_PACKAGES` in Play Console /
     `bundletool`. **Never upload the sideload AAB from
     `PUBLISHED.md`** (run `51829141846`, aab sha256 `383e47b7…`,
     178,955,422 B) — it is also mirrored as the **`aab-latest` GitHub release
     asset** (same 178,955,422 B; release notes now carry a do-not-upload
     warning) — or the `apk-latest` APK. Sideload builds carry
     `REQUEST_INSTALL_PACKAGES` + the GitHub updater.
   - **Privacy policy URL (T-380):**
     `https://anaypurohit0907.github.io/StyleMe.ai/privacy.html` — **verified**
     live 200, hosted sha256 `46d38506…` == `docs/privacy.html` (includes the
     mask-edit sync disclosure, T-399/T-400). Re-check 200 at submission time.
   - **Listing copy (T-381):** title / short description / full description /
     6 screenshot captions / "What's new" — the gated listing-copy section in
     this file (Vesper copy gate).
   - **Graphics (T-382 §7):** icon
     `docs/logo-concepts/pocket-hanger-512.png` (512×512 32-bit RGBA);
     feature graphic
     `docs/logo-concepts/play-feature-graphic-1024x500.png` (1024×500).
   - **6 phone screenshots:** capture per the §7 3-minute script on the live
     build (1080×2400 portrait, no device bezels), captions from T-381.
   - **Contact email:** `ap1851@srmist.edu.in`.
   - **Upload key:** CI release keystore in GitHub secrets
     (`ANDROID_KEYSTORE_*`); first upload enrolls **Play App Signing** (the CI
     key becomes the upload key). Keep the keystore + passwords safe — a lost
     upload key needs a Play upload-key reset.
4. **16 KB page-size check:** after upload (or in the pre-upload Play Console
   compatibility warning), open **Test and release → App bundle explorer** and
   confirm the AAB shows **no 16 KB page-size issue** (Google requirement for
   native apps targeting API 35+; updates blocked without it from 2027-02-01).
   If warned, stop and rebuild on current Expo/RN/ONNX versions — do not roll
   out. Optional local check on an extracted native lib:
   `readelf -lW lib*.so | grep LOAD` should show alignment `0x4000`.

### 8.1 Create the app

1. Play Console → **All apps → Create app**.
2. App name **`StyleMe`**; default language **English (United States)**;
   App or game: **App**; Free or paid: **Free**; accept Developer Program
   Policies + US export laws.
3. Confirm package **`com.o_anay.styleme`** (permanent; matches `app.json`) and
   **Play App Signing** (Google-managed default; CI key = upload key).

### 8.2 Store listing (Grow → Store presence → Main store listing)

- **App name** ≤30 chars — `StyleMe` (or T-381 title).
- **Short description** ≤80 chars, **full description** ≤4000 chars — T-381 copy.
- **App icon** 512×512 — `docs/logo-concepts/pocket-hanger-512.png`.
- **Feature graphic** 1024×500 —
  `docs/logo-concepts/play-feature-graphic-1024x500.png`.
- **Phone screenshots** — the 6 shots from §7 in order, with T-381 captions.
- **Category:** Lifestyle (app). **Tags:** optional. **Contact email:**
  `ap1851@srmist.edu.in`.
- **Privacy policy URL:** `https://anaypurohit0907.github.io/StyleMe.ai/privacy.html` from §8.0 (live 200; verified — hosted page sha256 `46d38506…` == `docs/privacy.html`, includes mask-edit sync disclosure).
- Store settings: **not designed for children**; do not enroll in Families.

### 8.3 Release: upload the Play AAB

**A. Production path (account exempt from the closed-testing rule):**
1. Release → **Production → Create new release**.
2. Upload `/tmp/styleme-play-aab/app-release.aab` (from §8.0; never the
   sideload AAB).
3. Release name **`0.1.0 (1)`** — versionName `0.1.0`, versionCode `1` from
   `app.json` (Play reads them from the AAB; if Play reports the versionCode is
   already used, bump `app.json` + rebuild — first upload is expected to be 1).
4. Release notes: T-381 "What's new" (≤500 chars, plain, no overclaims).
5. Review release → confirm **Play App Signing** enrolled, no errors and no
   16 KB page-size warning → Save → **Roll out to production** (100% full
   rollout; app is free, no server migration risk).
6. Complete §8.4 forms, then **Submit for review** (§8.5).

**B. Closed-testing path (personal account created after 2023-11-13):**
1. Testing → **Closed testing → Create track → Create new release**; upload the
   same Play AAB; release name `0.1.0 (1)`; same release notes.
2. Save + roll out to closed testing; add **12 tester emails** (testers must
   opt in and stay opted in for **14 continuous days**; opt-out resets the
   count; **internal testing does not count**).
3. Complete §8.4 forms. After 14 continuous days → apply for production access
   → wait for Google review → then Production release.
4. Dec 31 launch proceeds on `apk-latest` + Reddit (§8.7) regardless.

### 8.4 App content forms (Policy → App content) — exact answers

| Form | Answer |
|---|---|
| Privacy policy | URL from §8.0 (required; live 200) |
| Ads | **No ads** |
| App access | **All functionality available without login** (no credentials; reviewer note: "No account — open app, take a photo or pick from gallery, see outfit picks.") |
| Content rating (IARC) | Category: Utility/other; **No** to violence, sexual content, profanity, drugs, gambling, public UGC/social sharing (photos stay private on-device) → expect Everyone / PEGI 3 or Teen |
| Target audience | **18+** (or 13+ minimum) — not designed for children; do not enroll Families |
| Data safety | §3 answers: photos/videos **not collected**; location **not collected**; personal info **not collected**; device/other IDs **collected** (app functionality); app activity/other user content **collected** (app functionality + personalization); crash logs **collected** (diagnostics; user can turn off in Settings); encrypted in transit **Yes**; data deletion: no account — reset learning / clear app data + contact email for requests; no data sold; no ads/tracking |
| News / Financial / Health / Government apps | **No** to all |
| Advertising ID | **No** (no GAID/IDFA) |
| Content declarations | No ads, no in-app purchases; free app |

### 8.5 Submit

1. Review the Play Console dashboard: store listing, app content, release,
   **Pricing & distribution** → select countries/regions (Anay's call; e.g.
   all countries or India + US + testers' regions), free.
2. **Send for review** (Production) or save the closed-testing release (§8.3B).
3. Record: submission UTC time, track, release name `0.1.0 (1)`, AAB sha256 +
   bytes from §8.0, account path (exempt vs closed testing).
4. **Timing:** new-app review commonly takes 1–3+ days (sometimes longer) —
   submitting on Dec 31 may not be live on Dec 31. Do not delay the Dec 31
   wave waiting for review; monitor email + Play Console.

### 8.6 Post-approval

- When live: announce the Play link (public copy gate if a new string), update
  docs that still say "not on Play yet" only **after** it is actually live
  (T-385/Vesper note). Sideload `apk-latest` stays available.
- Same package `com.o_anay.styleme`: testers moving from sideload to Play
  should uninstall the sideload APK first.
- Rollback: Play Console → halt rollout (staged) or submit a new version;
  sideload rollback = re-publish `51805137022` per `docs/PUBLISHED.md`.

### 8.7 Fallback — Dec 31 launch never waits on Play

If Play is blocked (account rule, review delay, policy rejection, privacy URL
not ready):
1. Dec 31 morning US: post the lead Reddit draft (r/androidapps) from Anay's
   10k+ karma account — `docs/MARKETING_PLAN.md` §8.2; friends-first message
   already sent — linking
   `https://github.com/anaypurohit0907/StyleMe.ai/releases/tag/apk-latest`.
2. `apk-latest` = wave-12 run `51829141846` / head `d55556bb` / apk sha256
   `eb9e456a…` / 210,393,185 B (`docs/PUBLISHED.md` truth); release body +
   QR (`docs/apk-qr.png`) live.
3. Finish Play submission afterward; announce Play when approved. No app code
   changes are needed for the fallback.

### 8.8 Do-not list

- Do **not** upload the `apk-latest` APK/AAB, the sideload `styleme-aab-release`
  artifact, or the `aab-latest` release asset (sideload carries
  `REQUEST_INSTALL_PACKAGES` + the GitHub updater → policy rejection risk).
- Do **not** promise Play availability on Dec 31 before review approval (and
  before the closed-testing rule is cleared if it applies).
- Do **not** paste unverified privacy policy wording/URL — the verified live
  page is sha256 `46d38506…` (T-380/T-385 + T-399/T-400; re-check 200 at submit).
- Do **not** bump `versionCode` without rebuilding the AAB that matches it.

## 9. Play Store listing copy pack (T-381)

_§9 copy gate **APPROVE** (Vesper; 2026-12-26, char limits re-verified 2026-12-28). Nothing here gets posted until Anay submits the Play listing._

### 9.1 App title (limit 30; 26 chars)

```
StyleMe — Wardrobe Outfits
```

### 9.2 Short description (limit 80; 62 chars)

```
Outfits from your own clothes. On-device, private, no account.
```

### 9.3 Full description (limit 4000; 2485 chars)

```
Most styling apps sell you a trend, or ask you to shop. StyleMe starts with what you already own.

I'm bad at styling. Every "outfit inspiration" thing online is just trends trying to sell me clothes. So I built a small Android app that photographs your clothes, tags them on your phone, and picks outfits from your own wardrobe.

WHAT IT DOES
• Add your clothes with the camera or from your gallery. The app cuts out each garment and tags it on your device — category, color, formality, fabric.
• Pick an occasion and the app reads the weather for your city.
• Today shows up to three outfit picks from your wardrobe (a small wardrobe may get one). Tap one to see why: color harmony, formality match, fabric weight for the weather, and what works together.
• Mark pieces in the wash and they drop out of picks until they're back.
• Every pick is honest. If your wardrobe has no great answer for a rainy funeral, StyleMe shows the least-bad option and says so.

YOUR PHOTOS STAY ON YOUR PHONE
• No photo upload. Photos and cutouts live in the app's private storage on your device.
• No account, no email, no password.
• No ads. No trackers. No third-party analytics. We don't sell or share your data.
• The vision tagging and outfit engine run on your phone, offline.
• Anonymous sync: the app syncs an anonymous device ID plus garment attributes and embeddings, wear/learning events, and small grayscale mask grids when you adjust a cutout, to our server automatically (on by default); photos are never part of it. Crash reports (Sentry) are on by default to help fix bugs and can be turned off in Settings. Weather lookup sends your typed city to Open-Meteo. Full policy: https://anaypurohit0907.github.io/StyleMe.ai/privacy.html

WHY IT'S DIFFERENT
• Your clothes, your rules — no trend feed, no shopping links, no affiliate deals.
• It shows its work. Every recommendation explains itself in plain language.
• Built from first principles, not a black box. The engine is explicit rules about color, formality, fabric, weather and coherence — tested against 1,050+ outfit situations.
• Free beta. No subscription, no item cap.

WHAT IT IS NOT
• Not an "AI stylist" chat. There is no LLM and no chat.
• Not a social network. No public profiles, no uploading outfits for likes.
• Not perfect. It is a rough beta — some tags will be wrong, and the app lets you fix them. Honest feedback is welcome: ap1851@srmist.edu.in

StyleMe is a wardrobe tool for Android. Your clothes, your rules.
```

### 9.4 Screenshot captions (6 — pair with T-382 shot list §7)

| # | Screen | Caption |
|---|---|---|
| 1 | Today picks | Today's picks — outfit ideas from your own wardrobe. |
| 2 | Why panel | See the why — color, formality, fabric and weather, explained. |
| 3 | Capture / review card | Snap a garment — tagged on your phone, never uploaded. |
| 4 | Adjust cutout | Fix the cutout — adjust the mask when the first cut isn't right. |
| 5 | Wardrobe grid | Your wardrobe — everything you own, finally in one place. |
| 6 | Style DNA | Style DNA — the taste the app has learned from you. |

### 9.5 What's new / first Play release notes (limit 500; 302 chars)

```
First Play release of StyleMe (0.1.0).
• Outfit picks from your own clothes, tagged and matched on your phone.
• Weather and occasion aware — every pick shows its reasoning.
• Photos stay on your device; no account, no ads, no tracking.
• Fix tags, adjust cutouts, mark laundry, and see your Style DNA.
```
