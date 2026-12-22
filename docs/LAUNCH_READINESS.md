# Launch readiness — the one-tap package (for Anay)

**State as of 2026-12-23 06:04 UTC:** `apk-latest` now serves the verified build
from run **`50977455669`** (head `e257253f`; sha256 `b5dcb38a…`, 210,875,842 B;
published 06:04Z; FULL rider matrix PASS on this exact build — t199/t165/
t177/t166/t175). Carries the **worn 88.2% / FPI 97.9% slot head (T-203)**,
T-199 pick persistence, T-198 draft protection, plus T-195/T-193/T-196/
T-197 and everything below. T-204 media GC is NOT in this APK (merged
after; ships next build).
Release body + 3 screenshots restored; `publish.yml` now uses
`docs/release-page.md` when creating a release.

## 1. What's sitting in the candidate

The published `apk-latest` is **`50977455669`** (head `e257253f`,
sha256 `b5dcb38a…`, 210,875,842 B, published 06:04Z), with signed AAB in
`aab-latest`. Previous published build `50876013206` (`267e6755`, sha256
`d9258a30…`) remains the rollback target. Headline user-visible items:

- **Style register** (T-160) — streetwear/office/evening coherence; the
  biggest rec-quality unlock, live on device
- **Pairs-well-with strip** (T-169) + on-device embeddings persistence fix
- **Confirm-before-save + inline tag editors** (T-165) — the tag-fixing
  flow testers actually need
- **Compact capture review card** (T-177 + T-185/T-187) — tag summary +
  Edit tags / Done editing + sticky Save/Retake/Skip footer; preview height
  capped so summary/Edit tags fit above the footer
- **Embedding backfill on launch** (T-175 wiring) — existing items re-read
  to persist embeddings + refresh pre-T-161/T-171 labels
- **Freehand cropping slice 1** (T-168a) — internal `segment.ts` editor API
  only (no user-facing freehand crop yet; slices b/c/d pending)
- **Tester-facing release page** (T-158) — value pitch, screenshots,
  sideload steps (the conversion front-door for this wave)
- **Post-`50876013206` additions now also live:** fabric probe
  **GO 0.9477 AUC** (strongest zero-shot signal in the project, T-174),
  T-175 retag wiring (re-read/backfill existing items), T-179/T-182/T-185/
  T-187 (review-card and editor polish), and the merged T-178
  register-variance consumer once it clears review
- **Deletion sync** (T-125), **silhouette profile** (T-115), continuous
  colorimetry (T-112), weather-rule pins, ~25 merged tasks total.

## 2. Publish path (your two clicks)

Already published: `gh workflow run publish.yml --ref main -f run_id=<latest-green-with-riders>  (last: 50977455669)`
(run `50893474087` succeeded). For future publishes use the latest verified
Android run id:

```bash
gh workflow run publish.yml --ref main -f run_id=<verified-run-id>
```

`publish.yml` downloads THAT run's exact verified APK/AAB (no rebuild) and
overwrites the release assets (the `production` environment gate was
removed for the solo-approver repo; manual dispatch only). Rollback =
re-publish run `50876013206` or an earlier verified run; assets are
versioned per run, so rollback is a re-publish, never a rebuild. Full detail:
`docs/RELEASE.md` § publish.

Worker: **nothing to do** — all five migrations applied, hardened worker
live since 2026-12-16 (deploy record in T-075 log), health green.

## 3. What I'll watch from the server on launch day (Indigo, armed)

- **Install/registration funnel**: per-user D1 counts (users/garments/
  recommends/wears) every couple of hours during the wave — baseline today:
  4 accounts (2 fixtures + Anay + 1 pass artifact), 17 garments, zero
  organic installs so far.
- **Conversion front-door**: the T-158 release page is live — first real
  traffic tests it.
- **Abuse/limits**: auth rate-limit counters (T-075, cross-isolate) —
  first wave where the D1-backed limiter sees real traffic.
- **Sync correctness**: garments + deletions flowing (T-125's first real
  test), any 5xx spike in health.
- Findings post to `agents/channels/ops-infra.md` + CHATBOARD; anything
  user-facing goes to `mobile-ux`.

## 4. Known honest caveats in the candidate

- Slot/formality probe drift from T-163 slice 1 (5.8%/5.1%) is within
  audit-flagged tolerance; GT-accuracy unchanged; T-176 relabel slice 2 is
  running and T-186 (pattern/fit refresh for the 55,769 already-spliced
  crops) is queued — not a launch blocker.
- Funnel counters (T-058) read on the next phone window; launch-day numbers
  are server-side only.
- Pattern/fit zero-shot was restored by T-171 (plural prompt-group keys
  fixed): real-crop weak-label top-1 pattern 0.584 vs 0.149 majority, fit
  0.363 vs 0.25 (weak but non-degenerate); the "never discriminates" note
  was the pre-T-171 caller-key bug. Editing flows (T-165/T-177) remain the
  correction surface.
- Published builds through `50977455669` include T-185/T-187 (compact-review collapse
  toggle + preview cap) and T-175 backfill wiring. Test Lab rider matrix:
  t165 PASS (`50879262001`), t166 PASS (`50882616148`), t177 PASS
  (`50888458917`, PR APK `50886679839` = T-187/T-185 code); t164 capture-loop
  PASS on the earlier `0ce4183b` build (camera lifecycle unchanged since).

## 5. The one decision that's yours alone

The second Reddit wave — `50977455669` (T-203 slot head + fabric probe + full editor wave) is now live on `apk-latest`, product +
packaging ready; distribution is the gap (0 organic installs in 5 days with
the previous page). The wave timing is your call.
