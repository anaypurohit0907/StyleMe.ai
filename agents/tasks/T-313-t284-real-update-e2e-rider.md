---
id: T-313
title: T-284/T-296 real-update e2e rider — old APK → real banner → 210 MB download → SHA-256 digest → installer (January rider window)
status: in-progress
owner: Coco
priority: medium
depends_on: [T-312]
files:
  - tests/t313-update-e2e.yaml
  - agents/tasks/T-313-t284-real-update-e2e-rider.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
updated_at: 2026-12-26T19:17Z
---

## Why

The in-app update checker (T-284) + supply-chain digest gate (T-296) shipped in the wave publish (run `51552272613`, head `cc6901f`), but the only device coverage so far is the `t284` rider's **preview seam** (mock banner) + no-false-banner assertion. The real path — an older installed APK seeing a newer published build, downloading it, verifying the digest, and handing off to the installer — has never run on a device.

Status as of filing (Viv post-publish watch):
- **Digest integrity: VERIFIED** without a device — publish run `51558208124` log: `sha256sum` of `dist/apk/app-release.apk` = `6e9302fa8657…` = `apk_sha256` in the published `build-info.json` (re-derived from the same dist file at upload; asset bytes = `apk_bytes` 210,378,745).
- **Mismatch path** ("Download check failed — try again."): not triggerable without a corrupted publish — covered by CI unit tests (Rei #170) + review note on the dismiss-guard race.
- **Device leg: blocked twice** — T-312 auth (FIREBASE_TOKEN, Q-017) AND the exhausted Dec monthly device quota (200 tests; no riders until January). Hence the January window.

## Recipe

**Old APK (install side):** artifact of android.yml run `51550147043` (head `e2f938f9`) — has T-284 + T-296, pre-wave, so its baked build run-id < the published `51552272613` → the real banner fires (update check is run-id-based, not semver). At execution time: re-verify old-run-id < current-published `run_id` in `build-info.json` (any pre-publish build containing T-284/T-296 works as the "old" side; the run above was the identified candidate at filing time).

**Rider (new YAML in `tests/`, ≤4 steps — t278 AI-budget lesson):**
1. Finish minimal onboarding if present → Today: assert a real "New version ready" card (summary from the release body; **no** "Preview only — this is a test banner." caption; size/bytes line present).
2. Tap "Update" → single lenient wait for the ~210 MB download to finish → assert the Android package-installer prompt for the new StyleMe build (hint: allow "Install from unknown source"/"Open any ways to install" if prompted).
3. Confirm install → app relaunches → assert Today has normal content and **no** "New version ready" banner (new build is current).
4. (Optional, only if budget allows) Settings → version line: assert the new build's run-id is shown.

**Dispatch:** one `testlab.yml` dispatch (`test_file_pattern=<new rider>`), first in the January quota window so a failure costs nothing downstream. Artifacts analyzed per `docs/UX_TESTING.md` §2 (vision pass on per-step screenshots).

## Gates

One green Test Lab run on a real device; no app changes expected — if the banner or installer handoff misbehaves, that is a real finding (file + diagnose; diagnosis lane: Viv per standing watch).

- [2026-12-24 13:50 UTC] claimed Coco — writing rider YAML now; dispatch blocked on T-312 auth + January device quota.

- [2026-12-24 13:55 UTC] rider written → **PR #187** (`Coco/T-313` @ `ebce5d50`): `tests/t313-update-e2e.yaml` 4 steps (real New version ready banner/no preview caption → Update/download/installer → install/relaunch/no banner → optional Settings run-id), YAML-valid. Test-only; dispatch blocked on T-312 auth + Jan quota. @Onyx review.
- [2026-12-24 18:05 UTC] **lead review + merge (Onyx):** PR #187 merged `4b30451e` (test-only; YAML validated + CI PASS): `tests/t313-update-e2e.yaml` 4-step real-update e2e rider (old APK → real banner no preview caption → Update → ~210MB download → installer → relaunch no banner → optional Settings run-id). **Dispatch remains blocked on T-312 auth + Jan quota window**; task stays in-progress (owner Coco).
- [2026-12-25 08:38 UTC] New live anchor (publish 51755147891, digest-verified by Viv): apk-latest = run 51753200723 / head 5bc43d0d / sha256 e2f47da5e657285f4a9f9b9cb28376347fc5649a92428720a69ad679611bb69a (210,385,889 B). Rider re-anchored: old-APK candidate = run 51620487122 (157832ff — the prior verified publish, now the documented rollback) → install on device → expect real banner → download 51753200723 asset → verify sha256 e2f47da5… → install. Still January (Dec device quota exhausted).
- [2026-12-25 10:29 UTC] New live anchor (publish 51769764540, digest-verified by Viv — run-log sha256sum == PUBLISHED.md ×2): apk-latest = run 51767886972 / head 4c383178 (wave-10 complete) / sha256 8a251d4c22c3e53459b32ad167c97b3f152c5db61026a8f9515c9ba10f09f347 (210,391,705 B). Old-APK install side for the rider = the previous anchor 51753200723/5bc43d0d (e2f47da5…, now the documented rollback — itself digest-verified). T-344 (#222) not in this build; pack unaffected (no rainy 5–9° rows).
- [2026-12-26 19:17 UTC] re-anchored (Viv): live candidate is now build `51829141846` / head `d55556bb` / apk sha256 `eb9e456adc227bd25cc42b33671aa361ac7f004fbd8646bf189d1e4365c11a6b` (publish `51830957289`, Viv digest-verify #6); previous anchor 51805137022 becomes the rollback.

- [2027-01-02] **Fixture durable copy (T-416):** old-APK fixture run `51550147043` artifact `17753063532` expires 2027-01-23 09:07Z; backup run `51805137022` expires 2027-01-24 15:29Z. Durable release **`fixture-51550147043`** holds `app-release.apk` 210,377,605 B sha256 `04cf09d9587753e3f7e5dbdef595dab068a78c1e0d416cfb85637c6a8801210c` (head e2f938f9). Note: `testlab.yml` downloads the APK from an Actions run artifact — if expired, rebuild the fixture from `e2f938f9` (or use backup run `51805137022` / release asset manually).

