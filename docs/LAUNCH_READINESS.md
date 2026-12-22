# Launch readiness — the one-tap package (for Anay)

> **Live published state is machine-generated:** see [`docs/PUBLISHED.md`](PUBLISHED.md)
> (updated by `publish.yml` on every publish — run id, head sha, sha256, bytes,
> timestamp, rollback). The dated snapshot below is human-written context.

**State as of 2026-12-22 11:50 UTC:** `apk-latest` now serves the verified build
from run **`51019504777`** (head `b8caa7bb`; sha256 `267f2744…`, 210,900,934 B;
published 11:50Z; FULL 7/7 rider matrix PASS on this exact build — t209/t210/
t165/t166/t175/t177/t199). Carries the **Anay-feedback wave**: T-209 cutout
touch layer + fallback-editable, T-216 Settings tab + theme picker (system/
light/dark/surprise me), T-213 why-panel dark contrast, T-210 full-spectrum
color picker (hue/sat/brightness bottom sheet, 3 colors), T-207 tagger health
+ retry, T-206 occasion fallback, T-212 restore meta, T-211 401 re-auth, plus
T-198/T-199/T-204 and everything below. T-162 subtype v2 (15-class head) and
T-217/T-218 merged after this build — next candidate run `51046621842`
(head `0b1601e0`, green).
Release body + 3 screenshots preserved; `publish.yml` uses `docs/release-page.md`
when creating a release.

## 1. What's sitting in the candidate

The published `apk-latest` is **`51019504777`** (head `b8caa7bb`,
sha256 `267f2744…`, 210,900,934 B, published 11:50Z), with signed AAB in
`aab-latest`. Previous published build `50977455669` (`e257253f`, sha256
`b5dcb38a…`) remains the rollback target. Headline user-visible items:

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

Already published: `gh workflow run publish.yml --ref main -f run_id=<latest-green-with-riders>  (last: 51019504777)`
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
- Published build `51019504777` carries the full Anay-feedback wave (T-209/T-210/
  T-216/T-213/T-207/T-206/T-212/T-211 + T-198/T-199/T-204). Test Lab rider
  matrix on this exact build (7/7 PASS): t209 `51025079518`, t210 `51041834138`,
  t165 `51047589807`, t166 `51043133655`, t175, t177, t199.

## 5. The one decision that's yours alone

The second Reddit wave — `51019504777` (Anay-feedback wave: fixed cutout editor, full-spectrum color picker, Settings/theme picker, tagger health, plus slot head + fabric probe) is now live on `apk-latest`, product +
packaging ready; distribution is the gap (0 organic installs in 5 days with
the previous page). The wave timing is your call.
