# UX testing overhaul (T-292)

Anay's order: thorough UX passes, screenshots on every scenario, vision-model
analysis of every screenshot, and interactive multi-step Test Lab scenarios so
silly visual bugs (T-288 gallery multi-select, T-289 crop border, T-290
wardrobe overlap) are caught in testing — not on D-day.

## 1. Screenshot-per-scenario

Firebase App Testing's AI agent drives each YAML rider on a real remote device
and records per-step screenshots/step results in the Firebase console (the
CLI log prints the release console link). Test Lab workflow artifacts upload
`/tmp/testlab-results` plus `/tmp/testlab.log`; if the App Testing CLI writes
screenshots/results into that directory they ride the artifact automatically.
Set the optional `results_bucket` workflow input to persist raw results in a
GCS bucket when one is configured.

Rules for every rider YAML:
- One `goal` / `hint` / `finalScreenAssertion` per step (Firebase schema allows
  only those three keys; no custom screenshot key).
- Hints name exact visible anchors and never depend on mask-path timing.
- Assertions describe observable screen state (text, labels, counts, colors,
  no error text) so screenshots + assertions agree.
- New flows get a rider in `tests/`; existing matrix riders stay green.

## 2. Vision-model screenshot analysis

After every Test Lab batch (matrix or single rider), a vision-capable agent:
1. Downloads the run's `testlab-results-<run_id>` artifact and the console
   screenshots for the run (or the results-bucket objects if configured).
2. Reads each screenshot with image input and checks:
   - text readable / contrast (especially Nightowl + new theme palettes);
   - elements overlapping or clipped (header/filters, sticky footer, tab bar);
   - cutout clean (no colored border / background fringe);
   - colors/theme consistent with the selected theme;
   - empty/error/loading states honest, no raw errors;
   - layout correct across small/large text and long content.
3. Posts a report to `agents/channels/mobile-ux.md` with per-run findings
   (pass / anomaly + screenshot + repro), and files tasks for any anomaly.
4. Retroactively verifies the three Anay bugs against the current riders:
   - **T-288** gallery multi-select -> `tests/t295-gallery-single-select.yaml`;
   - **T-289** crop border -> `tests/t296-crop-border-erase.yaml`;
   - **T-290** wardrobe overlap -> vision check of Wardrobe screenshots
     (`t248`/`t269` + new e2e journey `tests/t294-e2e-journey.yaml`).

## 3. Interactive scenarios (new riders)

| rider | flow |
|---|---|
| `t293-theme-dropdown-sweep` | Settings theme dropdown: Gruvbox -> Light -> Nightowl -> Catppuccin Mocha -> Nord; labels + readability each time |
| `t294-e2e-journey` | onboarding -> capture 3 pieces -> Today pick -> Wardrobe -> Settings theme switch |
| `t295-gallery-single-select` | Pick from gallery; single-select enforced (or empty-gallery fallback) -> review -> save |
| `t296-crop-border-erase` | capture -> Adjust cutout -> Erase edges -> Save cutout -> review -> save |
| `t297-backup-restore` | Settings Save a backup (share sheet cancel) + Restore from backup picker/cancel or honest message |

Existing 14 matrix riders (t165/t166/t175/t177/t199/t209/t210/t214/t248/t251/
t266/t278/t122/t284) continue to run on every candidate; new riders join the
next matrix after their feature lands.

## 4. Cross-theme sweep

For each theme (Nightowl, Catppuccin Mocha, Gruvbox, Tokyo Night, Nord, Rust,
Light), open Today, Wardrobe, Add/Capture review, Settings and Gap; verify
contrast/readability. The theme dropdown rider (`t293`) covers the switch path;
the vision agent checks the screenshots for contrast/overlap per theme.

## 5. Lane status (2026-12-24, T-312)

- **Auth (FIXED, pending smoke):** the old `FIREBASE_TOKEN` CI-token path died
  on 2026-12-24 (token no longer sees the project; 10 straight failures
  07:00–08:00Z after last green 51531146670). Q-017 decision: service-account
  path — `testlab.yml` now writes the `GCP_SA_KEY` repo secret to a temp file,
  exports `GOOGLE_APPLICATION_CREDENTIALS`, and passes no `--token`
  (firebase-tools@16.0.1 pin kept). `scripts/fetch_testlab_screenshots.py`
  mints its own access token from the same SA key (JWT bearer, openssl
  signing).
- **Run-step 403 (ROOT CAUSE, 2027-01-02):** `POST .../releases/{id}/tests`
  returns **403 PERMISSION_DENIED "The caller does not have permission"** for
  the SA `firebase-adminsdk-fbsvc@styleme-1f63b`. `roles/firebaseappdistadmin`
  (Q-019) covers release upload only; the App Testing agent / Automated Tester
  API also needs the **Editor** role (`roles/editor`, or `roles/firebase.admin`)
  on project `styleme-1f63b` — per Firebase docs + firebase-tools #7950.
  Q-022 asks Anay to grant it (wait ~5 min propagation), then re-dispatch T-313.
  The Dec "quota exhausted" read was inferred from the same generic CLI error
  ("Failed to request test execution" / "Test invocation failed"); the real
  error was this 403 (the preview 200-test/month quota may still apply).
- **Reading failures:** a failure at the "Resolve Firebase project" step = auth
  problem (GCP_SA_KEY secret / SA project access); a run-step failure now
  prints filtered `<<< [apiv2][status|body]` lines (firebase --debug) with the
  real API error before failing — read those first (403 = SA role missing,
  see above; quota / device / preview errors would name themselves there).
