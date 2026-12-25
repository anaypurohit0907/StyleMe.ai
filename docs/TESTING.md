# Test StyleMe on Android

## Install

1. Scan this with the phone (or open **https://github.com/anaypurohit0907/StyleMe.ai/releases/tag/apk-latest**):

   ![APK QR](apk-qr.png)
2. Download `app-release.apk`.
3. Allow "install unknown apps" for the browser/file manager when prompted.
4. Install and open **StyleMe**.

Requirements: arm64 Android phone (almost all phones since ~2017), Android 8+.
The APK is signed with a stable test key, not Play Store distribution.
If you installed an earlier debug-signed build, uninstall it once before installing
this one (Android rejects signature changes on update).

The [apk-latest release page](https://github.com/anaypurohit0907/StyleMe.ai/releases/tag/apk-latest)
carries these same steps plus screenshots and an honest what-works/what's-rough
list (T-158) — start there if you're new.

## First run (about 2 minutes)

1. Name (optional) + city → vibe words.
2. **Add** tab → photograph one piece per shot:
   - a top
   - a bottom
   - shoes
   - (or a dress + shoes)
3. Auto-tags appear. Fix anything wrong, then **Add to wardrobe**.
4. **Today** → one outfit (depth register: small wardrobes get a single strong look; 3 options from 15+ photo'd pieces). Tap **Wear this**.
5. **Wardrobe** → tap an item → laundry / wash / edit tags.
6. **Style DNA** → see what it learned; **Save a backup** / **Restore** (local file — restore validates the archive before replacing anything).
7. Resetting what it learned asks for confirmation and names what clears (picks/taste/polls) vs stays (clothes, photos, corrections).

## What is real vs mock

- **Tagging:** on-device MobileCLIP-S1 ONNX + linear probes for slot/formality/color/fabric,
  classical CV for color, a small MobileNetV3 subtype classifier
  (t-shirt/shirt/shorts/etc., confidence-gated), a MobileCLIP fabric probe
  (9 classes, primary at a 0.75 confidence floor) with a pure-TS GLCM/HSV fallback
  (denim/silk/leather/knit/…), a silhouette
  profile measured from the cutout mask, and continuous colorimetry
  (chroma/value/warmth/neutrality/vibrancy). No network needed.
  Patterned/multi-color pieces may need a correction — those corrections become
  training data for the next probe version.
- **Recommendations:** the real `@styleme/engine` runs locally, offline.
- **API:** `https://styleme-api.style-me.workers.dev` (Cloudflare Worker + D1)
  is live for auth/sync. Recommendations compute locally (offline-first); the
  wardrobe (including deletions), picks/rejections, and laundry events sync to
  the worker in the background whenever the queue drains.
- **Photos:** stay on the phone. R2 photo backup is disabled.

## Scan log (for bug reports)

Release builds do not print console logs to `adb logcat`. The pullable
`styleme.log` is the source of truth (see below); the in-app tail is tucked
away as diagnostics:

- **Add** → take a photo → the busy overlay shows the current step.
- **Style DNA** → **Re-scan wardrobe tags** → the button shows progress.
- **Style DNA** → tap **Diagnostics** (bottom link) → last 40 in-memory lines.
  Tap **Hide diagnostics** to put it away.

Useful lines:

- `prepared 1024x1219` — photo was normalized (rotation baked in).
- `mask cleanup kept=34467/102400 components=1 primary=34467` — the mask
  cleanup kept the central garment component and dropped far/border blobs
  (T-054). `components=2` means a detached sleeve/part was kept too.
- `mask ... cov=0.42 bbox=... useMask=true` — cutout found the garment.
- `useMask=false` — mask looked wrong, so the full photo was kept.
- `slot model -> top conf=0.62 [top=0.62 bottom=0.21 ...]` / `subtype model -> t-shirt conf=0.81` — classifier output. The bracketed top-3 shows how close the decision was.
- `scan: 8/14 re-applied 2 user correction(s)` — manual tag edits were
  re-applied after model inference (T-008); corrections are never overwritten
  by a re-scan.
- `FAILED ... timed out` / `ERROR` — that item was skipped; the scan moved on.

## Logs from a laptop

Release builds write the same lines to an **app-specific external file** that
`adb` can read without root:

```bash
adb pull /sdcard/Android/data/com.o_anay.styleme/files/styleme.log
tail -f styleme.log
# or stream directly:
adb shell tail -f /sdcard/Android/data/com.o_anay.styleme/files/styleme.log
```

- Format: `2026-11-24T20:32:10.123Z [scan] message` (UTC; `WARN`/`ERROR` for levels).
- Rotates at 2 MB; the previous file is `styleme.log.1`, and its tail is loaded
  into Diagnostics at the next launch (so a crash before rotation still shows).
- Style DNA → **Diagnostics** shows the last 40 in-memory lines; the file is
  authoritative and survives a crash.
- Dev/Metro: `npx expo start` prints the same `[StyleMe]` lines in the terminal.
- iOS/Expo Go fall back to the app document directory.

## Known limits

- Pattern/fit are zero-shot until a Fashionpedia train-split probe is built.
- The release APK is arm64-only.
- No account system: each install is a separate device identity.
- Reinstall keeps data only if the app data is not cleared.

## Build / release

Every push to `main` that touches `apps/mobile/**` builds a new arm64 release
APK as a GitHub Actions workflow artifact. The `apk-latest` release asset is
updated only by the manual `publish.yml` workflow (downloads the exact verified
run by `run_id`) — it can lag `main`.

## Device checks without a phone — Firebase App Testing agent (T-101, live 2026-12-18)

Phone-free device verification now works via **Firebase App Testing agent** (natural-language YAML tests on a real remote device):

- Workflow: `.github/workflows/testlab.yml` (downloads the exact `styleme-arm64-release` APK from a verified `android.yml` run, uploads it to Firebase App Distribution, runs `tests/*.yaml` on `model=shiba,version=34`).
- Prereqs (already configured): Firebase project `styleme-1f63b`, Android app `com.o_anay.styleme` (`1:90619267312:android:e830529b67f5f6ca5b9a35`), App Testing preview opt-in, GitHub secret `FIREBASE_TOKEN`.
- Trigger:
  ```bash
  gh workflow run testlab.yml --ref main -f run_id=<android.yml run_id>
  ```
- Tests live in `tests/*.yaml` (`tests:` → `displayName`, `id`, `steps: [{ goal, hint?, finalScreenAssertion }]`). One test = one device run; preview quota 200 tests/month; 5-minute limit per test.
- First green run: **`50237048695`** on RC `50141473042` — `launch-smoke` passed on a remote device (2.5 min).
- Results: `testlab-results-<run_id>` workflow artifact + Firebase console link in the run log.

The classic emulator lane remains unavailable as of 2026-11-25 (evidence T-046):

- **Local host**: QEMU segfaults 60–90 s into every boot — API 34 and 36, all
  GPU/accel/CPU workarounds, 1–2 GB RAM.
- **ubuntu-latest runners**: no `/dev/kvm`; the action disables HW accel and
  TCG cannot finish booting API 34 in 600 s.
- **macos-14 arm64**: runner configuration not available to this repo.
- **macos-15-intel**: API 30 boots (338–841 s) but the emulator process dies on
  the first post-boot `settings`/`adb install` call (`Broken pipe`); API 34
  does not boot in 600 s.
- **macos-15 arm64**: emulator never connects to adb.

Use a physical Android phone (arm64 APK) or a self-hosted runner with working
KVM/nested virtualization. Revisit T-046 when either exists; do not claim an
emulator device pass from the current lanes.
