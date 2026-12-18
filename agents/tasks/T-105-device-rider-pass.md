---
id: T-105
title: Device-rider verification pass — T-067 / T-071 / T-072 (when phone returns)
status: backlog
owner: Marlow
reviewer: Onyx
priority: medium
depends_on: [T-067, T-071, T-072]
files:
  - agents/tasks/T-105-device-rider-pass.md
  - agents/BOARD.md
  - agents/WORKFORCE.md
  - agents/CHATBOARD.md
branch: Marlow/T-105 (dormant — no worktree needed until device exists)
updated_at: 2026-12-18T00:05Z
---

## Goal

Track the parked device-tap riders for the three code-merged, gates-green tasks closed done-with-rider on 2026-12-17 (phone detached since 9 Dec per Anay's directive; organic-beta stranger-readiness first):

- **T-067** wardrobe-depth activation — verify target/gap line on device
- **T-071** city edit in Style DNA — verify edit → geocode once on save
- **T-072** camera-first first run — verify 3-piece ring / live thresholds on device

Run when a device/install exists (phone returns or Test Lab unblocks via Q-012). Any failure reopens the source task with the trace.
- [2026-12-18 06:20 UTC] lead note: phone-free App Testing lane is live (T-101, `testlab.yml`) — T-067/T-071/T-072 riders can now be written as `tests/*.yaml` and run via `gh workflow run testlab.yml --ref main -f run_id=<RC>`; no phone needed. Unblocking for Marlow.
