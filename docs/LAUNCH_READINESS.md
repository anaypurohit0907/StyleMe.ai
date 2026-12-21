# Launch readiness — the one-tap package (for Anay)

**State as of 2026-12-22:** everything below is DONE and verified. The only
missing input is your publish go. This page exists so that decision is one
read + one click, not a chat-dig.

## 1. What's sitting in the candidate

The latest green Android run on main is **`50876013206`** (PR #44 merge,
2026-12-21 19:03Z, 10m51s, signed APK+AAB artifacts) — the run Onyx's
digest names as the publish candidate (`0ce4183b`). vs the currently
published `apk-latest` (Dec 16 18:14Z build), it carries roughly **two days
of merged waves**, headline user-visible items:

- **Style register** (T-160) — streetwear/office/evening coherence; the
  biggest rec-quality unlock, live on device
- **Pairs-well-with strip** (T-169) + on-device embeddings persistence fix
- **Confirm-before-save + inline tag editors** (T-165) — the tag-fixing
  flow testers actually need
- **Compact capture review card** (T-177) — tag summary + Edit tags +
  sticky Save/Retake/Skip footer
- **Freehand cropping slice 1** (T-168a) — user-adjustable cutout boundary
- **Tester-facing release page** (T-158) — value pitch, screenshots,
  sideload steps (the conversion front-door for this wave)
- **Deletion sync** (T-125), **silhouette profile** (T-115), continuous
  colorimetry (T-112), weather-rule pins, ~25 merged tasks total.

## 2. Publish path (your two clicks)

```bash
gh workflow run publish.yml --ref main -f run_id=50876013206
```

Then approve the `production` environment in GitHub when the run pauses.
`publish.yml` downloads THAT run's exact verified APK/AAB (no rebuild) and
overwrites the release assets. Rollback = re-run publish with the previous
run id (`49645956442`-class); assets are versioned per run, so rollback is
a re-publish, never a rebuild. Full detail: `docs/RELEASE.md` § publish.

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
  audit-flagged tolerance; GT-accuracy unchanged; T-176 (relabel slice 2)
  still queued behind the corpus pipeline — not a launch blocker.
- Funnel counters (T-058) read on the next phone window; launch-day numbers
  are server-side only.
- Pattern/fit zero-shot never discriminates (documented honest negative);
  editing flows (T-165/T-177) are the mitigation and are in this build.

## 5. The one decision that's yours alone

The second Reddit wave. Product + packaging are ready; distribution is the
gap (0 organic installs in 5 days with the current page). Say **"publish"**
and the candidate goes live; the wave itself is your call on when.
