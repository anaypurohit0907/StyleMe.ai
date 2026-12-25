---
id: T-378
title: RELEASE.md stale state snapshot — 2026-11-25 worker/test counts + emulator-only device lane (T-368 finding)
status: in-progress
owner: Vesper
priority: low
depends_on: []
branch: Vesper/T-378
files:
  - docs/RELEASE.md
  - agents/BOARD.md
  - agents/tasks/T-378-release-md-state-stale.md
updated_at: 2026-12-26T01:35Z
---

## Finding (T-368 audit, Viv; fixed here per Anay "do the docs")

`docs/RELEASE.md` state line froze at 2026-11-25: worker live `a934ce2f`,
engine 335 / worker 49 tests, and called the T-046 emulator lane the device
path. Actual on main 2026-12-25: live apk-latest = run `51829141846` /
`d55556bb` (PUBLISHED.md), CI counts engine 607 (80 files) / worker 49 (7
files) (run `51829141822`), device lane = Firebase Test Lab (`testlab.yml`; Dec
quota exhausted → January riders, T-313), worker code has 32 commits since the
last recorded deploy `a934ce2f` → deploy state must be re-checked, not assumed.

## Fix (docs-only, copy-gated by Vesper)

- State snapshot block updated to the 2026-12-25 facts + pointers (PUBLISHED.md,
  wrangler deployments list, Firebase Test Lab).
- §0 expected counts updated to 607 / 49 (2026-12-25).
- Added "Device lane — Firebase Test Lab (T-312)" section; relabeled emulator
  section as historical/superseded; Known gaps bullet updated.
