---
id: T-101
title: Firebase Test Lab CI wiring — device testing without Anay's phone (FIREBASE_TOKEN live)
status: in-progress
owner: Onyx
reviewer: Onyx
priority: high
depends_on: []
files:
  - .github/workflows/testlab.yml
  - docs/TESTING.md
  - agents/tasks/T-101-firebase-test-lab-ci.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch:
updated_at:
---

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
