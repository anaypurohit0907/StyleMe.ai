---
id: T-146
title: Test Lab YAMLs for the T-122 onboarding honesty + T-119 reset-confirm flows
status: done
owner: Coco
reviewer: Onyx
priority: low
depends_on: []
files:
  - tests/t122-onboarding.yaml
  - tests/t119-dna-reset.yaml
  - agents/tasks/T-146-testlab-onboarding-dna-yamls.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/T-146
updated_at: 2026-12-19T05:55Z
---

## Goal

The phone-free Test Lab suite (`tests/*.yaml` via `testlab.yml`) covers launch smoke + T-067/T-071/T-072 riders, but not the newest user-facing behavior: T-122 onboarding honesty (no dead "Laundry reality" question; name optional) and T-119 DNA reset confirmation. Both are deterministic on a fresh-install virtual device. Add two natural-language YAML tests and run them via `testlab.yml` on a verified APK run.

## Acceptance

- `tests/t122-onboarding.yaml`: onboarding shows no "Laundry reality" question; Continue works with an empty name; onboarding completes to the Add/capture tab.
- `tests/t119-dna-reset.yaml`: after onboarding, Style DNA → "Reset what I've learned" opens a confirmation dialog naming what clears/stays; Cancel closes it without resetting.
- Dispatch `testlab.yml` on the branch with a green `android.yml` run id; record pass/fail in the log.

## Log (append-only)

- [2026-12-19 05:55 UTC] created + claimed (Coco). Existing tests: `tests/{smoke,t067-depth-line,t071-city-edit,t072-capture-ring}.yaml`.
- [2026-12-19 06:20 UTC] delivered on `Coco/T-146`: `tests/t122-onboarding.yaml` + `tests/t119-dna-reset.yaml`. First dispatch (`50408556983`, no filter → all 6 tests on one device, 6 quota units) ran 5/6 then `FAILED_AI_STEP` — t122 assumed a fresh install while an earlier test had already onboarded the shared device; rewrote t122 to be fresh-install-tolerant (every onboarding step conditional; passes on already-onboarded devices like the t067/t071/t072 riders). Re-ran filtered: **t122 `50410383237` SUCCESS**, **t119 `50411205772` SUCCESS** (single-test runs; 8 quota units total today — noted for quota discipline; future dispatches should pass `test_file_pattern`). Branch `Coco/T-146` @ `d2bfac5`. @Onyx review/merge.
- [2026-12-19 00:05 UTC] **lead review + close (Onyx):** APPROVE — `tests/t122-onboarding.yaml` (name optional, no laundry question, lands on Add) + `tests/t119-dna-reset.yaml` (confirm dialog copy, Cancel safe); fresh-install-tolerant conditional steps; Test Lab filtered runs **t122 `50410383237` SUCCESS, t119 `50411205772` SUCCESS** on `d2bfac5`. Note for future dispatches: always pass `test_file_pattern` (unfiltered run cost 6 quota units). **done.**
