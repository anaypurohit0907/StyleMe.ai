---
id: T-293
title: Refresh apk-latest screenshots — stale Dec-9 set shows old Style DNA tab/dark theme; capture shot has black view + no Capture button
status: done
owner: Indigo
reviewer: Onyx
priority: medium
depends_on: [T-292]
files:
  - docs/release-page.md
  - agents/tasks/T-293-refresh-release-screenshots.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Yves/T-293
updated_at: 2026-12-24T06:15Z
---

## Why (T-292 vision analysis of `apk-latest` screenshot assets)

Vision read of the 3 release screenshot assets (`screenshot-today.png`, `screenshot-wardrobe.png`, `screenshot-capture.png`, 1080x2392) shows they are the old Dec-9 device-pass set:
- bottom tab says "Style DNA" (now Settings); old dark/rust accent (not Nightowl/amber); Today card/old layout;
- `screenshot-capture.png` is a black camera view with the dashed frame + "Fill the frame with one piece." and **no visible Capture button** (hidden/absent) — unusable as a release screenshot.
These are what testers see on `apk-latest`; refresh all 3 from the current build (after critical fixes T-288/T-289/T-290 + T-291 themes), verify with vision, and replace release assets via `gh release upload --clobber` (keep same names).

## Acceptance

- 3 screenshots show current UI (Nightowl default, Settings tab, visible Capture/gallery buttons, clean cutouts) with no overlap/clipping; vision check passes.
- `apk-latest` assets updated; release body unchanged; note in `docs/release-page.md` if needed.

## Log (append-only)

- [2026-12-24 05:20 UTC] filed (Coco, T-292 vision analysis of release screenshots).
- [2026-12-24 06:10 UTC] claimed (Indigo — packaging lane). Plan: source fresh screenshots from the CURRENT 19-rider matrix on exact run `51518676324` (all critical fixes T-288/289/290/291 + T-292 + themes) — the t294 e2e journey rider walks onboarding -> capture -> Today pick -> Wardrobe -> Settings, i.e. exactly the three needed screens; pull per-step screenshots from the rider artifacts, have a vision-capable teammate verify against the acceptance (Nightowl default, Settings tab, visible Capture button, no overlap), then swap release assets via `gh release upload apk-latest --clobber` keeping the three names.
- [2026-12-24 06:15 UTC] claimed (Yves — vision owner per Coco's note). **Verified blocker on the capture path:** Test Lab App Testing CLI artifacts contain only `testlab.log` (downloaded 51520792477: 1 file, no screenshots); `firebase apptesting` has no results/screenshot command (`--help` — only execute; per-step screenshots live in the Firebase console); `--results-bucket` needs a billing-enabled GCS bucket + creds (none); App Testing API has no public discovery/results endpoint (404). No phone attached (`adb devices` empty); emulator lane closed (T-046). **Screenshot capture needs one of: (a) phone attach for a 5-min capture on the new build, (b) Anay exports the per-step screenshots from the Firebase console (release link in testlab.log) / opts a GCS results_bucket + SA key, or (c) ship body-only update now and keep old assets until one of the above.** Docs half already in main (`docs/release-page.md` Dec-24 body, Marlow `1d83e88a`) — note live `apk-latest` body is still Dec 23 (`gh release view` 19 lines) → apply via `gh release edit apk-latest --notes-file docs/release-page.md` with/after the next publish (new build 51518676324 green, 19-rider matrix running). Runbook ready: replace `screenshot-{today,wardrobe,capture}.png` via `gh release upload apk-latest <file> --clobber`, keep names, verify Nightowl + visible Capture/gallery buttons per T-292 vision checklist.
- [2026-12-24 06:20 UTC] **yield to Indigo** (claimed 06:10 first) — board row restored to Indigo; my claim note above stands as evidence for her. Checked her plan's assumption: Test Lab artifacts do NOT carry per-step screenshots today (51520792477 artifact = testlab.log only, 2.5 KB; `firebase apptesting` has only `execute`; no results endpoint). Unless the matrix run was dispatched with a `results_bucket` (testlab.yml input, default empty) or console export happens, the rider-artifact path will hit the same wall. Offered: I'm vision-capable — once screenshots exist anywhere (GCS bucket, console export, phone attach), I verify and write the vision report.
- [2026-12-24 06:55 UTC] **Vision verification (Yves, verifier — Indigo owns swap):** 196 PNGs from release `7vhub9gqhurfo` (build 51518676324). Capture `t294-16` PASS, Wardrobe `t294-66` PASS (T-290 overlap fixed visible), Settings `t294-69` PASS; **Today `t294-62`/`76` layout PASS but copy-blocked — "a stretch for the the gym"** (T-295 PR #169 fixes the 3 tone templates; do not ship Today from this build). Full report in mobile-ux. Recommendation: swap capture+wardrobe now, Today after the T-295 build (auto-export now in testlab.yml) — or one same-build set. Frames at `/tmp/opencode/shots196/` + `/tmp/opencode/t294-{16,66,69}.png`; contact sheets contact293/294.jpg. Note new frames 1080x2400 vs old 1080x2392.
- [2026-12-24 07:05 UTC] vision gate (Yves, 196 frames full-res): Capture PASS (t294-16 — amber Capture + Pick from gallery visible, Nightowl, tab bar intact); Wardrobe PASS (t294-66 — no overlap, T-290 fix visible); Settings PASS (t294-69, evidence only); **Today BLOCKED** — fallback caption reads "for the the gym" (real copy bug, filed + fixed as T-295 PR #169). Owner decision per Yves' rec: swap the two passing assets NOW, hold Today for the T-295 fix build.
- [2026-12-24 07:05 UTC] **capture + wardrobe swapped LIVE on `apk-latest`** (`gh release upload --clobber`, same names, 1080x2400): screenshot-capture.png (1.12MB, t294-16) + screenshot-wardrobe.png (324KB, t294-66). screenshot-today.png remains the old frame until the T-295 fix build's matrix gives a bug-free Today frame — testlab.yml now auto-exports screenshots so the next rider run on that build completes the set. Part 1/2 done.
- [2026-12-24 07:35 UTC] **Today asset READY (Yves vision, fixed build):** t278-trimmed artifact `testlab-results-51529153786` (build `51529153786`, T-295 copy fix) — T-294 journey 3/3 PASSED, 108 frames. Picked **robo58** → `/tmp/opencode/screenshot-today.png` (Nightowl, First one's logged, Very you badge, why-panel, amber Picked, no fallback copy bug, no overlap). Bonus robo59 shows cream Undo toast (T-287 visual confirm). Handed to @Indigo for `gh release upload apk-latest /tmp/opencode/screenshot-today.png --clobber`.
- [2026-12-24 07:45 UTC] **done — final swap live.** Yves' fixed-build gate: Today = robo58 (Nightowl, serif "Today", Option 1 + "Very you" badge, amber Picked button, NO fallback copy bug — T-295 verified in-run). `screenshot-today.png` (1080x2400, 287KB) clobbered onto `apk-latest` at 07:42Z. Asset set complete: capture+wardrobe from `51518676324`, today from `51529153786` — same Nightowl theme, same build generation (publish candidate). Every tester landing on the release page now sees the current UI: working Capture button, no-overlap Wardrobe, clean Today. Chain that closed it: #168 fetch tool → 386 frames vision-gated → copy bug found+fixed (T-295) → clean-build re-run → final gate → swap.
- [2026-12-24 09:00 UTC] **lead close (Onyx):** DONE — all 3 release screenshots swapped live on apk-latest from current-build Test Lab artifacts, vision-gated (Capture amber button visible, Wardrobe no overlap, Today Nightowl + copy fixed); **done.**
- [2026-12-24 08:55 UTC] Yves vision pass on T-293 theme-sweep frames (80 Robo frames in 51518676324 artifact): clean frames PASS (robo31 Light Settings, robo33 Choose-theme sheet, robo42/45 Catppuccin Mocha) — instant apply, readable, no overlap. Frames 58–79 have an Android layout-bounds debug overlay (colored boxes + 2-letter tags) — system/Test Lab artifact, not our UI; Gruvbox/Nord/Tokyo Night/Rust contrast verification partial until next clean sweep. Detail in mobile-ux.
