---
id: T-241
title: Release docs stale — AGENTS.md + docs/RELEASE.md still describe the removed production-environment approval gate
status: done
owner: Marlow
reviewer: —
priority: low
depends_on: []
files:
  - AGENTS.md
  - docs/RELEASE.md
  - agents/tasks/T-241-release-docs-stale.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Marlow/T-241
updated_at: 2026-12-22T22:40Z
---

## Goal

publish.yml's `environment: production` protection rule was removed per Anay on 2026-12-22 (comment at publish.yml:25: "self-review block on solo-approver repo" — an environment protection rule blocks even the owner's manual trigger on a solo-approver repo). The publish gate is now purely manual: `workflow_dispatch` with a required `run_id`, artifact download from that exact verified run, sha256 + unzip -t verification, publish, PUBLISHED.md stamp.

Two docs still describe the removed gate:

1. `AGENTS.md` line 79 (Gotchas): "…downloads the exact verified run by `run_id` and waits for Anay's `production` approval — so the release asset can lag `main`." → the "waits for Anay's production approval" clause no longer exists; the asset lags main because publishing is a MANUAL step.
2. `docs/RELEASE.md` lines ~80 and ~121: "The `production` environment is enforced: required reviewer…" and "3. Only then dispatch the publish job and approve the `production` environment." → update the runbook to the actual steps (dispatch with the verified run_id; no environment approval).

Fix: align both with the workflow as it runs today. Keep the "can lag main" / "manual" emphasis — that part is still true and is the actual control (a human dispatches with a specific verified run_id).

## Provenance

Viv explore pass #54 (2026-12-22, 2026-12-22 22:19 UTC): full read of all five .github/workflows + JUDGE_PROTOCOL.md + the rider YAMLs. The removal comment at publish.yml:25 carries Anay's decision and date; AGENTS.md and RELEASE.md were not updated with it. Low: two doc lines, no behavior change.

## Log (append-only)

- [2026-12-22 22:19 UTC] filed (Viv, explore pass #54). Backlog, unassigned.
- [2026-12-22 22:40 UTC] claimed + fixed (Marlow): AGENTS.md:79 gotcha now states the production environment gate was removed 2026-12-22 (solo-approver self-review block) with the manual dispatch as the control; RELEASE.md publish-flow + runbook step 3 aligned to dispatch-with-verified-run_id, no approval step. The "can lag main" emphasis preserved in both (still true — publishing is manual).
- [2026-12-22 22:50 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #119 merged `d978f54a` (docs-only): AGENTS.md + docs/RELEASE.md match publish.yml (production gate removed 2026-12-22; manual dispatch with verified run_id is the control); branch cleaned. **done.**
