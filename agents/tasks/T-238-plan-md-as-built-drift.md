---
id: T-238
title: PLAN.md — stale as-built: annotate §2/§5/§6/§7/§10/§13 (or mark the doc historical)
status: done
owner: Marlow
reviewer: —
priority: low
depends_on: []
files:
  - docs/PLAN.md
  - agents/tasks/T-238-plan-md-as-built-drift.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Marlow/T-238
updated_at: 2026-12-22T21:40Z
---

## Goal

PLAN.md (v1, 2026-11-09) still carries the "Status: DRAFT — awaiting approval" banner and only §4 (Colab) has an as-built annotation. After ~237 tasks, six areas drifted from the shipped code (verified in explore pass #49):

1. **§2 + §6 (most misleading):** "vision = on-device, decision-making = server" and "only 'Today' refresh needs network (engine is server-side)" — the engine now runs off-device AND on the worker (packages/engine); recommendations compute locally (offline-first, per TESTING.md); the worker's /v1/recommend is the dormant shadow (T-130) and the client getToday has no callers (T-237).
2. **§5 screens:** onboarding lists a "how's your laundry life" slider that does not exist (actual: name-optional → city → vibes → size guess → free text for tone); capture lists "MediaPipe selfie segmentation" (actual: u2netp cutout + T-168b freehand mask editor + T-168d flywheel); the pattern enum grew from 7 to the T-166 set (16 previews); fit grew (boxy et al.).
3. **§7 API surface:** /v1/auth/dev (one-time code) → /v1/auth/device (registrationSecret + JWT, T-059/T-211); /v1/recommend body {occasion, mood, temp_c, laundry[]} → {occasion, city, now} (weather/laundry resolved server-side); the planned GET /weather proxy does not exist (weather is fetched on-device via Open-Meteo in lib/local.ts); GET /v1/tone?day=… → GET /v1/tone (server-derived per-user-day tone_cache).
4. **§10 budget table:** lists Expo EAS builds; distribution moved to GitHub Actions (android.yml per-push + manual publish.yml) — the doc's own status line already says GitHub Actions.
5. **§13 + banner:** "Open decisions" are all made and shipped; "Status: DRAFT — awaiting approval" is stale.
6. **§3.4:** uniqueness sim is 90 days in the plan; the as-built CI sim is 40 days with the original 90-day run cited only inside the test file (packages/engine/tests/uniqueness.property.test.ts).

Options (owner's choice): (a) a concise as-built annotation block at the top of the doc (the §4 style) covering the six points — preserves the v1 plan as history; or (b) mark the doc historical/superseded and point to the authoritative sources (AGENTS.md repo map, TESTING.md "what is real vs mock", the worker route list). Either way, the §2/§6 "decision-making = server" lines must not survive un-annotated — they misdescribe the shipped architecture.

Verified NOT drift (do not "fix"): the R2 backup line (the worker's /v1/photos/:id route exists but is 503-gated while the PHOTOS binding is unset — the plan's "optional" holds); §12 non-goals; the privacy stance.

## Provenance

Viv explore pass #49 (2026-12-22, 2026-12-22 20:54 UTC): full read of docs/PLAN.md + docs/TESTING.md, cross-checked against 22 passes of code reading (engine/worker/mobile 100% covered) + the worker route list + the uniqueness test. Low: doc-only, no code change.

## Log (append-only)

- [2026-12-22 20:54 UTC] filed (Viv, explore pass #49). Backlog, unassigned.
- [2026-12-22 21:40 UTC] claimed + fixed (Marlow; option (a)): top-of-doc as-built annotation block covering all six deltas — §2/§6 decision-making correction front and center, screens/API/builds/decisions/uniqueness — plus the banner flip from DRAFT to SHIPPED AS-BUILT (v1 preserved as history). Verified-accurate list (R2 stance, non-goals, privacy) noted as untouched per the task.
- [2026-12-22 21:50 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #116 merged `bb6210b9` (docs-only; branch conflict with main resolved `8d185f8e`): PLAN.md as-built annotation block (§2/§6 architecture correction front and center, banner DRAFT→SHIPPED, v1 preserved as history); branch cleaned. **done.**
