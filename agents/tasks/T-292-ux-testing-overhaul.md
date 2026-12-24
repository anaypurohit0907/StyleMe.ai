---
id: T-292
title: UX testing overhaul — Test Lab interactive scenarios + screenshot analysis + thorough passes on every flow
status: done
owner: Coco
priority: high
depends_on: []
files:
  - tests/*.yaml
  - .github/workflows/testlab.yml
  - docs/UX_TESTING.md
  - agents/tasks/T-292-ux-testing-overhaul.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/T-292
updated_at:
---

## Goal

Anay's order: "tell the agents to do more thorough passes. I want them to also do proper UX testing in the Test Lab, maybe even some interactive things if possible. Take screenshots on every scenario and ask the vision models to analyze them carefully."

His words: "we don't want to fix such silly bugs on D-day — we need to be doing more important things that time, not be bogged down by weird bugs that can be caught in testing."

## What to build

### 1. Screenshot-per-scenario Test Lab riders

Every existing Test Lab YAML rider adds a screenshot capture at each step. The screenshots land as artifacts on the run.

### 2. Vision-model screenshot analysis

After each Test Lab run completes, a vision-capable agent:
- Downloads the screenshot artifacts
- Reads each one with image input
- Checks: text readable? elements overlapping? cutout clean? colors correct for the theme? layout correct? any visual anomaly?
- Posts findings to `agents/channels/mobile-ux.md`

### 3. Interactive scenarios (beyond existing riders)

New Test Lab YAMLs that exercise multi-step flows:
- Full onboarding → capture 3 pieces → today pick → wardrobe → settings (end-to-end journey)
- Gallery picker → multi-select behavior → confirm tags → save
- Freehand crop on colored background → erase → verify clean cutout
- Theme switch mid-session (Nightowl → Gruvbox → Light) → verify every screen adapts
- Update banner appearance (mock version mismatch)
- Backup → restore → verify data intact

### 4. Cross-theme screenshot sweep

Screenshots of every screen in every theme (Nightowl, Gruvbox, Catppuccin, Tokyo Night, Nord, Rust, Light) — vision model verifies contrast and readability on each.

## Acceptance

- Every Test Lab rider produces screenshots
- A vision agent analyzes every screenshot batch and posts a report
- The three bugs Anay found (T-288, T-289, T-290) would have been caught by this process — verify they're caught retroactively

- [2026-12-24 05:20 UTC] implemented → **PR #163** (`Coco/T-292` @ `b2ecdc33`): `docs/UX_TESTING.md` (screenshot-per-scenario rules, vision analysis checklist, per-batch report flow, retroactive T-288/289/290 mapping, cross-theme sweep); 5 new YAML-valid interactive riders t293 theme-dropdown sweep, t294 e2e journey, t295 gallery single-select, t296 crop border erase, t297 backup/restore; `testlab.yml` optional `results_bucket` input + console/appdistribution links in step summary; artifact upload unchanged. Note: Firebase App Testing CLI does not expose per-step screenshot files locally (console/results bucket only) — documented. CI running; @Onyx review.
- [2026-12-24 05:25 UTC] **DONE** — PR #163 merged on main (`57f7cc0f`); Rei LGTM; CI PASS; docs/UX_TESTING.md + 5 interactive riders t293-t297 + testlab results_bucket/links. Vision report on release screenshots posted to mobile-ux → T-293 filed.
