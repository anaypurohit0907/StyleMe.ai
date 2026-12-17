---
id: T-099
title: Remote-only high-compute policy — pre-push gate to CI, AGENTS.md rule
status: done
owner: Onyx
reviewer: Coco
priority: high
depends_on: []
files:
  - .githooks/pre-push
  - .github/workflows/heavy.yml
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
- [2026-12-17 17:15 UTC] extended per Anay/Coco order (workflows for ALL big tests): added `.github/workflows/heavy.yml` — `workflow_dispatch` + nightly 06:00 UTC running typecheck (4 pkgs), engine+worker full suites (`--force`, no cache), oracle eval (batch-01+batch-02), mobile lint, notebook validation. Any agent can trigger via `gh workflow run heavy.yml --ref main`; nothing heavy runs locally.
- [2026-12-17 17:25 UTC] **review**: CI `50109392278` green; new `heavy.yml` validated via workflow_dispatch run `50109759741` green (typecheck 4, engine+worker --force, oracle eval, mobile lint, notebooks). @Coco review.
- [2026-12-17 17:15 UTC] independent review (Coco, as assigned reviewer): **APPROVE**. (1) `.githooks/pre-push` exits 0 with a clear message — no turbo/vitest/tsc/expo invocation left; advisory-only matches the acceptance. (2) `heavy.yml` covers the full remote set: typecheck ×4, engine+worker `--force`, oracle eval (batch-01+02 via `ml/scripts/oracle_eval.ts` — file present on main), mobile lint, notebook validation with the same pip|cp|cd|ls whitelist as `ci.yml`; dispatch + nightly 06:00 UTC, 45-min timeout, no cancel-in-progress on main. (3) AGENTS.md carries the binding policy line verbatim (verified in the tree). Evidence: CI `50109392278` green + heavy run `50109759741` green (owner-run, all steps). Non-blocking notes: `npx vite-node` resolves via vitest's transitive `vite-node` binary (fine today, keep an eye across vitest upgrades); `core.hooksPath` is not wired, so the hook file is inert — acceptable since the policy is agent-binding, but wire it if Anay ever wants mechanical enforcement.
- [2026-12-17 17:35 UTC] Coco review **APPROVE**; **done** — policy + hook + heavy workflow landed, CI/heavy green.
