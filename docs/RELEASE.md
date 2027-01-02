# Release train + beta readiness

One source of truth for the next release window. **Deploy is Anay-gated** — this
file records order and commands, not authorization. Do not run the deploy steps
until Anay posts `deploy approved` on the chatboard.

_Live state (checked 2026-12-26 05:05Z; re-verified 2027-01-02 09:12Z — same deploy/version, no pending migrations): **live mobile release state is
machine-generated in [`PUBLISHED.md`](PUBLISHED.md)** — always use that for the
current `apk-latest` run/sha/digest. **Worker deploy 2026-12-26 05:05Z (Q-020
Option A, Anay `deploy approved`):** version
`f5fdaff4-ad8e-41bc-a219-485ee51374a1` on worker code from main `b4ff37c7` (includes
T-373 hardening); remote D1 migrations `0001`–`0007` all applied
(`0006_prefs_reset_at` + `0007_mask_edits` live). Verified: `/health` 200,
`/v1/auth/device` bad body 400, `/v1/prefs/reset` + `/v1/garments/:id/mask-edit`
return 401 unauthenticated (no longer 404), no pending migrations. Local AVDs
unusable on this host (T-046 x86_64 lane pending — use the Firebase App Testing
lane for device runs). Re-read the main SHA and rerun the suites at release time
(counts grow) — do not treat this snapshot as the release commit._

## 0. Pre-flight (always)

```bash
npm ci
npx turbo run test --filter=@styleme/engine --filter=@styleme/worker
npx turbo run typecheck --filter=@styleme/schema --filter=@styleme/engine \
  --filter=@styleme/worker --filter=@styleme/mobile
cd apps/mobile && npx expo lint
```

Expected: all engine + worker tests green, tsc ×4 clean, lint 0 errors (warnings tracked in CI). Counts grow — record the current run's totals at release time.
Do not release on red. Record the main SHA in the release note.

## 1. Version + migration inventory

```bash
# repo root
git rev-parse --short main                      # release SHA
(cd apps/worker && npx wrangler d1 migrations list styleme --remote)
```

Migration head is `0007_mask_edits.sql` (inventory: 0001–0007 incl. 0005_rate_limit_buckets, 0006_prefs_reset_at, 0007_mask_edits; re-list before deploy). Additive migrations (0004 `learn_events` + prune index, 0003 auth columns, etc.) are safe to leave in place on a worker-code rollback.

**Order: migrate first, deploy in the same session.** The 0002/0003 schema and
the deployed worker code are live-schema-sensitive; never migrate without
deploying, never deploy without migrating.

```bash
# repo root — applies pending migrations (head 0007) remotely, then prints the live version history
npm run db:migrate -w @styleme/worker
(cd apps/worker && npx wrangler deployments list)
```

## 2. Worker deploy (after Anay approval)

```bash
# repo root — one session: migrate, deploy, verify
npm run db:migrate -w @styleme/worker
npm run worker:deploy

curl -sS https://styleme-api.style-me.workers.dev/health
# -> {"ok":true,"ts":...}

# validation smoke (bad request must be 400, not 500)
curl -sS -o /dev/null -w '%{http_code}\n' \
  -X POST https://styleme-api.style-me.workers.dev/v1/auth/device \
  -H 'content-type: application/json' -d '{"deviceId":"x"}'
# -> 400
```

Notes:

- `JWT_SECRET` must already exist on the worker (`npx wrangler secret put JWT_SECRET`).
- Deploy order relative to mobile: the APK that stores `registrationSecret`
  (T-028) must ship in the same window or before the worker. Old APKs that lose
  their cached token against the hardened worker get a hard 403.
- Record the new version id from `wrangler deploy` in the release note.

## 3. Mobile APK (arm64)

Every push to `main` touching `apps/mobile/**` builds an arm64 release APK +
AAB as **workflow artifacts only** (`.github/workflows/android.yml`). Release
assets are published only by the **manual `Publish release assets` workflow**
(`.github/workflows/publish.yml`) after the build artifact and device/vision
evidence exist. It downloads the **exact artifacts from the verified run** —
it never rebuilds. The `production` environment gate was removed 2026-12-22
(solo-approver repo: the environment protection self-review-blocked even
Anay's own manual trigger); the control is the manual `workflow_dispatch`
with the verified `run_id` — a human publishes a specific verified build,
never the latest. The build also `curl`s the
`vision-v2` bundle over the tracked assets.

```bash
# 1. build (artifact only; note the run id)
gh workflow run android.yml --ref main
gh run list --workflow=android.yml --limit 1

# 2. after device/vision evidence, publish THAT run's exact artifacts
gh workflow run publish.yml --ref main -f run_id=<run-id>

# testers
gh release download apk-latest -p app-release.apk
adb install -r app-release.apk
```

Verify after install:

```bash
adb shell dumpsys package com.o_anay.styleme | grep versionName
adb shell run-as com.o_anay.styleme ls files 2>/dev/null || true
adb pull /sdcard/Android/data/com.o_anay.styleme/files/styleme.log
adb shell tail -f /sdcard/Android/data/com.o_anay.styleme/files/styleme.log
```

Check: boot to Today, tag one capture, one logged wear, Style DNA diagnostics
opens, `styleme.log` contains the startup + scan lines. The previous file is
`styleme.log.1`; the app loads its tail at the next launch (T-034).

### Publish gate (T-070)

A manual publish is allowed only when the exact artifact has evidence:

1. The Android run that produced the artifact passed typecheck ×4, engine +
   worker tests, mobile lint, vision-bundle assert, `expo export`, and the
   signed APK/AAB build (all steps are in the same run).
2. Install that artifact on the phone and record: cold launch with no `FATAL`,
   no `Maximum update depth`, no BlurView warning; stable pid; dark + light
   screenshots; one capture; `styleme.log` clean.
3. Only then dispatch the publish job with the verified `run_id` (no environment approval — the gate was removed 2026-12-22; the dispatch is the control).
4. Record the artifact `sha256` in the release notes / task log.

Local guard: `npm run hooks:install` once per clone enables `.githooks/pre-push`,
which is **advisory only** (T-099): it exits 0 without running tests/typecheck/lint
locally — CI on every code push is authoritative. High-compute work runs on CI/Colab,
never the laptop. Emergency bypass is `git push --no-verify`, with the reason in
`agents/CHATBOARD.md`.

### Emulator lane — blocked (T-046)

No working emulator lane as of 2026-11-25; use the Firebase App Testing lane
(`TESTING.md` § device checks) for device runs. Do not claim a device pass from
an emulator until this section changes.

- **Local host**: QEMU segfaults 60–90 s into every AVD boot (API 34/36, all
  GPU/accel/CPU workarounds).
- **ubuntu-latest runners**: no `/dev/kvm`; TCG cannot boot API 34 in 600 s.
- **macos-14 arm64**: runner configuration not available to this repo.
- **macos-15-intel**: API 30 boots (338–841 s), then the emulator dies on the
  first post-boot `settings` / `adb install` call (`Broken pipe`); API 34 does
  not boot in 600 s.
- **macos-15 arm64**: emulator never connects to adb.

Device checks require a physical Android phone (arm64 APK) or a self-hosted
runner with working KVM/nested virtualization. Revisit T-046 when either
exists.

## 4. Beta gates

| Gate | Target | How measured |
|---|---|---|
| Crash-free sessions | ≥ 99.5% | Sentry is live (apps/mobile/src/lib/sentry.ts; default-on, optional off in Settings, no PII, masked replays) + Play Console vitals after internal track + tester reports |
| Onboarding funnel | name/city → vibes → first capture → first wear | Style DNA → **Diagnostics** shows local counters (`onboarding_*`, `first_capture`, `first_wear`, `wear_logged`, `streak_milestone`, `poll_answered`); counts only, no PII/network |
| Testers | 5 | Play internal testing list + install confirmation |
| Retention | 2 weeks | tester check-in + the same local Diagnostics counters; no server analytics yet |
| Worker smoke | `/health` ok, auth 400/403 paths, one sync | commands above |

Funnel counters are device-local and privacy-safe: no device id, photos, or
content; they survive restarts and are shown only in Diagnostics.

### Play internal testing

1. Create the app in Play Console (package `com.o_anay.styleme`); upload the
   **Play AAB** — the `play-aab` job artifact **`styleme-play-aab-release`**
   from the latest green main `Android APK` run (`EXPO_PUBLIC_PLAY_BUILD=1`:
   strips `REQUEST_INSTALL_PACKAGES`, disables the updater; see
   `docs/PLAY_STORE.md` §8.0). **Never upload** the sideload
   `styleme-aab-release` artifact, the `aab-latest` release asset, or the
   `apk-latest` APK — they carry `REQUEST_INSTALL_PACKAGES` + the GitHub
   updater.
   **Versioning:** `versionCode` lives in `apps/mobile/app.json`
   (`expo.android.versionCode`) — prebuild copies it into Gradle. Play rejects
   a repeated code, so bump it in the same commit as any Play upload.
2. Testing → **Internal testing** is for your own device smoke (upload the
   Play AAB manually; no Play automation ships — uploads stay user-gated).
   **Internal testing does not count** toward Google's new-account rule:
   personal accounts created after 2023-11-13 need a **closed test with ≥12
   testers opted in continuously for 14 days** before applying for production
   access — check the account exemption first (`docs/PLAY_STORE.md` §4, §8.0
   item 1, §8.3B).
3. Testers opt in via the track link, install, run the §3 checklist.
4. Promote via `docs/PLAY_STORE.md` §8.3 (production or closed-testing path);
   only after the crash-free + retention gates hold.

## 5. Rollback

**Worker** — code rollback is one command; schema rollback is not automatic:

```bash
cd apps/worker
npx wrangler deployments list
npx wrangler rollback <deployment-id>
curl -sS https://styleme-api.style-me.workers.dev/health
```

- Rolling back past 0002 is unsafe without reverting the composite-PK schema:
  old `ON CONFLICT(id)` SQL errors against `(user_id, id)` and vice versa.
- `0004` (and later additive migrations through `0007_mask_edits`) are additive; a code rollback can leave them in place.
- `0003` auth columns are additive; pre-0003 code ignores them.

**APK** — `apk-latest` is updated only by manual publish. Keep the last known-good APK from
the workflow artifact (30-day retention) or rebuild from the previous main SHA;
there is no published APK history beyond GitHub release/artifact retention.
**Expiry watch:** current rollback run `51805137022` artifacts expire
**2027-01-24 15:29Z** (30-day retention); current Play AAB artifact
`18467699664` (run `53303213078`, verified T-417) expires **2027-02-01 13:46Z**
(durable archive release `play-aab-2027-01-02`, sha256 `3b29657f…`); superseded
`51928811033` expires 2027-01-25 09:59Z. **Durable archive (T-416, 2027-01-02):** release
`rollback-2026-12-26` holds `app-release.apk` (210,389,785 B, sha256
`2e5b9b1a3617a9247e67bb4949ea3bd2a50cfc22e955ed588a415954217cc228`) and
`app-release.aab` (178,953,696 B, sha256
`fbacc3d3f5636f03146f45834eb14c232b4f44ae2671013d8e3b9c953e50b32c`) — use
these (verify sha256) or rebuild from `cb8965ed` if the Actions artifacts have
expired.

**Lost registration secret (403)** — recovery is a fresh device id. In-app,
consent-gated recovery calls `resetDeviceIdentity()` (`apps/mobile/src/app/(tabs)/index.tsx:131`); the app-data-clear (Android) / fresh-install fallback still works and registers a new worker user. Local wardrobe/photos are unaffected only if the data was not cleared — say so honestly to testers.

## 6. Known gaps (do not paper over)

- Crash reporting is Sentry (default-on, optional off in Settings, no PII, masked replays); Play vitals still matter post-Play-upload; no product analytics SDK beyond Sentry + local Diagnostics counters.
- AAB builds in CI (`bundleRelease`) but Play uploads stay manual — deliberate,
  deploy/upload automation is user-gated.
- iOS has no CI build/signing lane yet.
- Emulator x86_64 lane pending (T-046); do not claim device checks before it boots.
- ModaNet/Fashionpedia corpora are non-commercial licensed — eval/research only
  until reviewed for commercial use.
