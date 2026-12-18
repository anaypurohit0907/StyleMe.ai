---
id: T-146
title: Test Lab YAMLs for the T-122 onboarding honesty + T-119 reset-confirm flows
status: in-progress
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
