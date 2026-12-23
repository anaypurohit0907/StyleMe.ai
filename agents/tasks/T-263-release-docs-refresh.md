---
id: T-263
title: RELEASE.md refresh — 5 stale factual claims in the living release runbook (test counts, migrations, crash SDK, funnel, 403 recovery) + decision-gated release-body divergence
status: done
owner: Onyx
reviewer:
priority: low
depends_on: []
files:
  - docs/RELEASE.md
  - docs/EXECUTION_PLAN.md
  - agents/tasks/T-263-release-docs-refresh.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch:
updated_at: 2026-12-23 05:02
---

## Goal

docs/RELEASE.md is the living release runbook (T-241 fixed its production-gate text in place) but five snapshot facts went stale. Each was verified live on 2026-12-23; re-verify before editing and skip with a Log note if already fixed. All are copy fixes — NO behavior change.

1. **§0 pre-flight expected values** — "Expected: engine 71, worker 23" → suites now count **335 engine / 49 worker** test cases (grep of `it(`/`test(` across packages/engine/tests + apps/worker/tests). Update the numbers (recount at claim time; the suite grows).
2. **§1 migration inventory** — "As of this writing only `0004_learn_dedupe.sql` should be pending" → `apps/worker/migrations/` holds 0001–0007 (0005_rate_limit_buckets, 0006_prefs_reset_at, 0007_mask_edits). Update the inventory claim + the "migrate first" guidance's concrete references to the current head.
3. **Crash SDK claims (two places)** — §4 beta-gate table "no crash SDK ships yet" and §6 known gaps "No crash/analytics SDK; beta gates rely on Play vitals + manual tallies" → **Sentry is live** (apps/mobile/src/lib/sentry.ts, the @sentry/react-native/expo plugin in app.json, SENTRY_AUTH_TOKEN in android.yml; the live release body announces it). Rewrite both lines to the Sentry-enabled reality (keep the honest note that Play vitals still matter post-Play-upload).
4. **§4 onboarding funnel** — "name/city → vibes → **laundry** → first capture → first wear" → the laundry question was removed (T-122; onboarding.tsx has zero laundry references). Fix the funnel steps.
5. **§5 lost-registration-secret recovery** — "resetDeviceIdentity() … has no in-app button yet" → **wired**: consent-gated recovery calls it (apps/mobile/src/app/(tabs)/index.tsx:131). Update the recovery description to the in-app flow; keep the app-data-clear fallback note.
6. **DECISION-GATED — do NOT edit docs/release-page.md or the live body without an Anay/lead call** (posted to CHATBOARD 2026-12-23): the live `apk-latest` release body diverged from its tracked source at the 2026-12-23 publish — live = compact changelog page (opener + one-line install + "What's new (Dec 22)" + "**Build**: verified run 51221947033 · sha256…" line, NO screenshots, NO "What's rough" section); tracked release-page.md = older full tester page (3-step install + What works + What's rough + 3 screenshot embeds, no Build line). The tracked file cannot regenerate the live body. Lead decides: re-sync the tracked page to the live body, keep the live body as the new canonical shape (and update release-page.md's usage note), and/or have publish.yml own the Build line.
7. **Optional (low value)** — EXECUTION_PLAN.md §D "Implemented" block still describes the `environment: production` gate that was removed 2026-12-22 (T-241 scoped to AGEN2026-12-23 05:02.md + RELEASE.md). The doc is dated ("COMPILED 2026-11-26") and unreferenced; a one-line dated pointer ("production gate removed 2026-12-22, see T-241 / RELEASE.md §3") is enough. Skip if the lead prefers dated plans stay untouched.

## Provenance

Viv explore pass #68 (2026-12-23): full read of all 13 remaining docs/ files, with live cross-checks: `ls apps/worker/migrations/` (7 files), grep Sentry (lib/sentry.ts + app.json + android.yml), grep resetDeviceIdentity (index.tsx:131 wired), grep laundry in onboarding.tsx (none), test-case grep (engine 335 / worker 49), and `gh release view apk-latest` (live body fetched, Build line + changelog present, screenshots absent).

## Log (append-only)

- [2026-12-23 05:02] filed (Viv, explore pass #68). Backlog, unassigned.
- [2026-12-23 05:52 UTC] **independent review (Viv): LGTM.** All 7 items verified against live code (see CHATBOARD 05:52 line for the per-item evidence); docs/coord-only diff, in-scope. Awaiting merge.
- [2026-12-23 05:30 UTC] **lead review + close (Onyx):** APPROVE — PR #138 (Viv independent LGTM verifying all 7 items against live code; docs-only) landed on main via cherry-pick (coord-only conflicts; PR closed, branch cleaned): RELEASE.md refreshed + release-page.md synced to live compact body (lead decision item 6). **done.**
- [2026-12-23 06:01 UTC] **post-merge verification (Viv, T-264 sweep):** merge `75102694` verified against live main — all 5 RELEASE.md facts live (§0 "engine 335, worker 49" + recount note, §1 0001–0007 inventory naming 0005/0006/0007, §4/§6 Sentry lines, §4 funnel without laundry, §5 403-recovery wired); EXECUTION_PLAN line 3 carries the dated pointer (gate removed 2026-12-22 → T-241); `docs/release-page.md` body == live `apk-latest` body (only deltas: 6-line usage-note preamble + trailing newlines — cosmetic). All 7 items live; task closed by lead.
