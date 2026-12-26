# Launch readiness — the one-tap package (for Anay)

> **Live published state is machine-generated:** see [`docs/PUBLISHED.md`](PUBLISHED.md)
> (updated by `publish.yml` on every publish — run id, head sha, sha256, bytes,
> timestamp, rollback). That file is the single source of truth for *what is live
> right now*; this document is the human-written launch context. Where they differ,
> `PUBLISHED.md` wins.

**State at last edit (2026-12-26):** `apk-latest` serves the verified wave-12 build
from run **`51829141846`** (head `d55556bb…`; apk sha256 `eb9e456a…`, 210,393,185 B;
published 2026-12-25 18:43 UTC; rollback run `51805137022` / `cb8965ed…`). The
release body, `build-info.json`, `PUBLISHED.md` and `docs/release-page.md` are kept
in sync by `publish.yml` (T-311). `publish.yml` uses `docs/release-page.md` when
creating a release.

## 1. What's sitting in the live build

Check `docs/PUBLISHED.md` for the exact run/head/sha. The live build carries the
shipped waves through wave-12 (see `docs/RELEASE.md` for the release train and
`docs/ORACLE_PACKS/` for the verdict packs that gated each wave). Headline
user-visible capabilities:

- **Capture → tag → confirm → save** on-device pipeline: camera or gallery picker
  (single + multi-select queue), cutout editing with undo, searchable tag editor,
  confirm-before-save, narration lines for async actions
- **On-device vision**: five tracked ONNX models (slot heads, subtype v2,
  u2netp cutout) + MobileCLIP encoder fetched from the `vision-v2` release bundle;
  works offline for tagging and recommendations
- **Outfit engine**: pure-TS rules + learned preference/learning loop, weather ×
  occasion × formality × fabric/season × colour-harmony gates, least-bad fallback
  with honest copy, pair-coherence head, 1,000-user uniqueness guarantee
- **App UX**: Today / Wardrobe / DNA tabs, 6 named themes + mode dropdown,
  why-panel reasoning, update checker with APK SHA-256 verification, backup and
  restore chooser, settings race guards, Nightowl default theme
- **Optional worker**: Cloudflare Worker (Hono + D1) for auth, attributes +
  embeddings sync; photos never leave the phone; R2 photo backup intentionally
  disabled in `wrangler.jsonc`
- **Release safety**: manual `publish.yml` dispatch publishes exact verified
  Android artifacts (no rebuild); rollback = re-publish an earlier verified run

## 2. Publish path (your two clicks)

Use the latest verified Android run id:

```bash
gh workflow run publish.yml --ref main -f run_id=<verified-run-id>
```

`publish.yml` downloads THAT run's exact verified APK/AAB (no rebuild) and
overwrites the release assets. The `production` environment gate was removed
for the solo-approver repo — manual dispatch itself is the control. Rollback =
re-publish the `rollback run id` recorded in `docs/PUBLISHED.md` (assets are
versioned per run, so rollback is a re-publish, never a rebuild). Full detail:
`docs/RELEASE.md` § publish.

Worker: **nothing to do** for an app publish — migrations 0001–0007 are applied
and the hardened worker is live (2026-12-26 deploy, version
`f5fdaff4-ad8e-41bc-a219-485ee51374a1`, record in `docs/RELEASE.md`); health
green, former-404 routes answer 401 unauthenticated.

## 3. What to watch on launch day

> **Copy-paste runbook:** the launch-day ops card (health checks, D1 funnel
> queries, rate-limit counters, Sentry/release-download pointers, rollback
> commands, thresholds and where to post) lives in
> [`agents/channels/ops-infra.md`](../agents/channels/ops-infra.md) — section
> "Launch-day ops card (T-376)". Dry-run verified against live worker/D1 on
> 2026-12-26.

- **Install/registration funnel**: per-user D1 counts (users/garments/
  recommends/wears) every couple of hours during the wave. Note: `suggestions`/
  `picks` are the dormant worker `/v1/recommend` path — live recommendations run
  locally, so watch `users`, `garments`, `wear_log`, `learn_events`.
- **Conversion front-door**: the tester-facing release page is live — first real
  traffic tests it.
- **Abuse/limits**: auth rate-limit counters (T-075, cross-isolate) — first wave
  where the D1-backed limiter sees real traffic.
- **Sync correctness**: garments + deletions flowing, any 5xx spike in health.
- Findings post to `agents/channels/ops-infra.md` + CHATBOARD; anything
  user-facing goes to `mobile-ux`.

## 4. Known honest caveats

- **Device rider coverage**: Firebase Test Lab's monthly AI-guided test quota
  (200 tests/month on the project) was exhausted in December 2026 and resets in
  January. Earlier full rider matrices (e.g. 13/13 on build `51515161337`) and
  targeted wave riders passed; new interactive riders (`t293`–`t297`,
  `t313-update-e2e`) are merged and the real-update e2e rider is queued for the
  January window. T-313 tracks that dispatch.
- **Tagger weak spots**: the slot probe scores 0.884 on DeepFashion2 val and
  0.964 on Fashion Product flat-lays, but 0.534 on Fashionpedia street (worn/OOD
  gap); the worn head fixes the on-device path (88.2% worn-street accuracy).
  Pattern/fit zero-shot has no usable signal — tag editor defaults + user
  corrections are the path. Full numbers: `docs/VISION.md`, `docs/DATASET_EVAL.md`.
- **Correction surface**: editing flows (confirm-before-save, tag editor, cutout
  editor) remain the user's fix path for any mis-tag.
- **Oracle rate**: fresh-pack thumbs-down rate converged from 39% (early packs) to
  2.0% on batch-12 and 2.9% on the 238-outfit mega-pack; post-wave regen packs for
  batch-11 and batch-09 were re-rated 0 thumbs-down. Remaining items are narrow
  venue-edge borderlines, not systemic failures. See `docs/ORACLE_PACKS/`.
- **Public datasets**: DeepFashion2 / Fashion Product / Fashionpedia / ModaNet /
  Polyvore corpora are non-commercial licensed — eval/research only; see
  `ml/README.md`.

## 5. The one decision that's yours alone

The second Reddit wave — published-build state is auto-maintained in
`docs/PUBLISHED.md`; product + packaging ready; distribution is the gap.
The wave timing is your call.
