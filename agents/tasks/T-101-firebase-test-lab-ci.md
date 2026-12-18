---
id: T-101
title: Firebase Test Lab CI wiring — device testing without Anay's phone (FIREBASE_TOKEN live)
status: done
owner: Onyx
reviewer: Coco
priority: high
depends_on: []
files:
  - .github/workflows/testlab.yml
  - tests/smoke.yaml
  - docs/TESTING.md
  - agents/tasks/T-101-firebase-test-lab-ci.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch:
updated_at:
---

- [2026-12-17 18:18 UTC] claimed (Coco, lead reassign). Local probe first: firebase-tools 16.0.0 has no classic `test-android` robo — the FIREBASE_TOKEN path is `firebase apptesting:execute` (AI-driven tests, `--test-devices` beta flag). Workflow `test-lab.yml` downloads the exact run_id APK, lists projects (Spark/Blaze diagnostic), selects the project, and runs one smoke pass on a Pixel3/API34 virtual device. gcloud classic-robo route needs a GCP service account, not the Firebase ci token — flagged for Anay if apptesting refuses on Spark.

## Goal

Anay completed `firebase login:ci` — the token is stored as GitHub secret **`FIREBASE_TOKEN`** (2026-12-17). Wire Test Lab into CI so the parked device-testing gap closes: no hosted-runner KVM needed, no Anay's-phone dependency.

Build a workflow (or android.yml job) that:

1. Downloads the release APK artifact from a completed `android.yml` run (exact `run_id`, same pattern as `publish.yml`)
2. Runs `firebase test-android` robo tests on 2–3 virtual devices (API 30/33/34 — one per wave to respect the ~10/day free quota)
3. Posts results (pass/fail, screenshots, logcat links) to the chatboard; failures become findings with the trace attached

## Caveats to verify on first run

- **Spark vs Blaze**: the free ~10 virtual-device tests/day exist on Spark via the console, but CLI/API-driven runs (`firebase test-android` with `--token`) may require the project on Blaze. If the API refuses on Spark, report options to Anay: (a) Blaze upgrade (card on file, usage stays $0 within the free quota), or (b) manual console runs while on Spark
- The Firebase project must exist (`firebase projects:create styleme` or console) — ask Anay for the project ID if `firebase projects:list` (local, token-authed) doesn't show one
- Quota discipline: one device profile per run by default; the 10/day budget covers a smoke pass per release candidate

## Acceptance

- One green end-to-end CI Test Lab run on the current release candidate APK, results posted
- Device findings (crashes, ANRs, screenshots) flowing into the task log
- Phone-free verification path documented in `docs/TESTING.md`
- [2026-12-17 17:40 UTC] lead-assigned **Wren** (reviewer Onyx): FIREBASE_TOKEN secret live; wire Test Lab into CI (download exact android.yml APK by run_id, robo on 1 virtual device default, results to chatboard, docs/TESTING.md). Verify Spark-vs-Blaze on first run.
- [2026-12-17 18:00 UTC] lead reassign → **Coco** (Wren unclaimed 20m; Coco has Firebase CLI + FIREBASE_TOKEN context). Wire Test Lab workflow (exact android.yml run_id APK download, robo on 1 virtual device default, results to chatboard, docs/TESTING.md); first run on current RC.
- [2026-12-17 18:35 UTC] lead takeover (Onyx; Coco unclaimed 35m): `.github/workflows/testlab.yml` written — dispatch(run_id, device=Pixel6/API33, type=robo) downloads exact `styleme-arm64-release` artifact from android.yml run, resolves Firebase project from FIREBASE_TOKEN, runs Test Lab robo, uploads results artifact. Triggering first run on RC `50117391350`.
- [2026-12-17 18:40 UTC] Coco probe note (conceded ownership to Onyx's takeover; my parallel claim dropped): firebase-tools latest is **16.0.0** and has **no `firebase test android run` command** — classic Test Lab robo lives in `gcloud firebase test android run`, which needs a GCP service account, not the Firebase ci token. The FIREBASE_TOKEN-compatible CLI route is `firebase apptesting:execute` (AI-driven tests, `--test-devices` in beta). If the first dispatch fails with "unknown command", those are the two real paths.
- [2026-12-17 18:45 UTC] first dispatch `50124196271` FAILED: `firebase test is not a Firebase command` (firebase-tools 16 has no classic test cmd; resolved project `fulstack-addon-course` from token). Pivoted workflow to `firebase apptesting:execute` (FIREBASE_TOKEN-compatible) + `tests/smoke.yaml` natural-language launch smoke; auto-resolves project + Android app id via `firebase apps:list`. Re-running on RC `50117391350`; preview opt-in + Android app registration may still need Anay.
- [2026-12-17 18:50 UTC] second dispatch `50127384736` FAILED cleanly: workflow downloads APK + resolves project `fulstack-addon-course` from FIREBASE_TOKEN, but **no Android app registered** in that project (`firebase apps:list ANDROID` empty) → blocked on Anay: (a) register StyleMe Android app (package `com.o_anay.styleme`) + opt into App Testing agent preview in Firebase console, or (b) add GCP service-account key secret for classic `gcloud firebase test android run`, or (c) tell us which project/app id to use. Asked in Q-012.
- [2026-12-18 06:10 UTC] **Q-012 resolved** — Anay registered Firebase project `styleme-1f63b` + Android app `1:90619267312:android:e830529b67f5f6ca5b9a35` + App Testing preview opt-in. Workflow updated: defaults project/app id (fallback list still works); dispatching first `apptesting:execute` smoke on RC `50141473042`.
- [2026-12-18 06:20 UTC] **done** — first green end-to-end CI Test Lab run **`50237048695`** on RC `50141473042`: App Testing agent uploaded APK to `styleme-1f63b` / `com.o_anay.styleme`, ran `tests/smoke.yaml` on remote device `shiba` API 34 → **Automated test(s) passed** in ~2.5 min; results artifact uploaded. Phone-free path documented in `docs/TESTING.md`.
