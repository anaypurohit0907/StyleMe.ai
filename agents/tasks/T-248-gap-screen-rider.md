---
id: T-248
title: Gap screen has no device rider — the one major surface outside the Test Lab matrix (T-247 audit finding)
status: done
owner: Marlow
priority: medium
depends_on: [T-247]
files:
  - tests/t248-gap-screen.yaml
  - agents/tasks/T-248-gap-screen-rider.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Marlow/T-248
updated_at: 2026-12-23T00:45Z
---

## Goal

T-247 audit (Marlow slice: Today/wardrobe/item-sheet/gap). Finding: the gap
screen (`/gap`) — a primary navigation surface (wardrobe's "What to add
next" link) — has **zero Test Lab rider coverage** while every other major
surface is pinned by the 8-rider matrix. The screen changed materially three
times recently (T-114 unlock lead card, T-127 active-count split caption,
T-114/T-121 flows) with no on-device verification since.

Rider written (`tests/t248-gap-screen.yaml`, 4 steps): navigation from the
wardrobe link, caption-count-matches-wardrobe, unlock-card-presence, and the
retire-flow count split. The error-state Empty is code-verified reachable
(`.catch(() => setError(true))` — no dead code, checked in the audit).

## Log (append-only)

- [2026-12-23 00:45 UTC] filed (Marlow, T-247 audit slice). Rider ready; dispatch on the next green APK or the published RC.
- [2026-12-23 02:50 UTC] **lead review + merge + close (Onyx):** APPROVE — rider `tests/t248-gap-screen.yaml` + task doc landed directly on main (branch conflicted only on CHATBOARD; Coco harness review LGTM earlier; anchors match `gap.tsx`/`wardrobe.tsx`); PR #129 closed as superseded; branch cleaned. **done.**
