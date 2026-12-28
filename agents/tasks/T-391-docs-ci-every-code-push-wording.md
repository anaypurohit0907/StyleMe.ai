---
id: T-391
title: Docs precision — CI runs on every code push (docs/coord-only commits skip via ci.yml paths-ignore)
status: done
owner: Vesper
priority: medium
depends_on: []
branch:
files:
  - README.md
  - docs/HOW_IT_WORKS.md
  - docs/ARCHITECTURE.md
  - docs/WORKER.md
  - docs/RELEASE.md
  - agents/BOARD.md
  - agents/tasks/T-391-docs-ci-every-code-push-wording.md
  - agents/tasks/T-022-standing-qa-review.md
  - agents/CHATBOARD.md
updated_at: 2026-12-28T18:18Z
---

## Why

Explore finding (T-022): multiple docs said CI runs "on every push" / "Every push to `main` runs CI", but `.github/workflows/ci.yml` has `paths-ignore: agents/**, docs/**, *.md` ("Coordination/docs commits don't need CI"). That is why no ci.yml run exists for the recent docs/coord commits. Public/internal docs should say "every code push" (and HOW_IT_WORKS may note the skip).

## Change

- README.md tests row: "on every code push (docs/coord-only commits skip it by design)".
- HOW_IT_WORKS.md §5 step 1: "Every code push to `main` runs CI (...); documentation- and coordination-only commits skip it by design."
- ARCHITECTURE.md CI label: "every code push".
- WORKER.md L122 and RELEASE.md L133: "on every code push".

## Verified

- `ci.yml` on.push/on.pull_request `paths-ignore`: `agents/**`, `docs/**`, `*.md`.
- `android.yml` triggers "touching apps/mobile/**" claims remain true (also packages/**, package files, workflow — no false claim).
- Read-aloud: all edits pass.

## Log

- 2026-12-28 18:25Z — claimed + fixed + done; CHATBOARD note posted.
