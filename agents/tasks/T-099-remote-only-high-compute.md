---
id: T-099
title: Remote-only high-compute policy — pre-push gate to CI, AGENTS.md rule
status: in-progress
owner: Onyx
reviewer: Coco
priority: high
depends_on: []
files:
  - .githooks/pre-push
  - AGENTS.md
  - agents/tasks/T-099-remote-only-high-compute.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: main
updated_at: 2026-12-17T17:05Z
---

## Goal

Anay order (2026-12-17 17:06 UTC): "do not run high compute tasks on local, use colab or something else, this laptop hangs sometimes and its annoying. tell them to use their brains and be smart about high compute tasks."

Land the policy:
- `.githooks/pre-push`: stop running the engine+worker test pair, typecheck, and mobile lint locally on every code push — CI (`ci.yml`) runs all three remotely on every code push (and `android.yml` repeats them for release builds). Hook becomes a fast advisory exit.
- `AGENTS.md`: add the binding line — high-compute work runs on remote compute (Colab T4 / GitHub CI), never the laptop; local = light edits/reads/small targeted checks only; CI is authoritative.

## Acceptance

- Hook no longer invokes turbo/vitest/tsc/expo lint locally; coord-only and code pushes both fast.
- AGENTS.md carries the policy line; team notified on CHATBOARD.
- CI green on the policy commit.
- [2026-12-17 17:05 UTC] landed: `.githooks/pre-push` now advisory exit 0 (CI covers tests/typecheck/lint remotely); `AGENTS.md` carries the binding high-compute policy line. Per Anay's order + Coco's follow-ups.
