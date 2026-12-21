---
id: T-148
title: D8 coverage/length — mask area fraction + bbox aspect + silhouette width-profile (cropped/midi/long, sleeve/hem coverage)
status: done
owner: Rei
reviewer: Onyx
priority: high
depends_on: [T-115]
files:
  - packages/schema/src/index.ts
  - packages/engine/src/silhouette.ts
  - packages/engine/src/rules.ts
  - apps/mobile/src/lib/tagger.ts
  - apps/mobile/src/lib/segment.ts
  - packages/engine/src/index.ts
  - packages/engine/tests/
  - agents/channels/vision-data.md
  - agents/tasks/T-148-coverage-length-d8.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Rei/T-148
updated_at: 2026-12-19T04:25Z
---

## Goal

P0 item 3 from `docs/PERCEPTION_DIMENSIONS.md` (D8): coverage/length perception proxy — mask area fraction of frame + bbox aspect + width-profile from the existing `silhouetteProfile()` primitive (T-115) / segmentGarment mask. Kill G8 (proportion), beach/gym coverage, layering gaps.

## Scope

- Derive coverage/length signal on-device from the already-computed mask (no new model): e.g. long/regular/cropped band for tops/bottoms/dresses, sleeve/hem coverage where the mask profile supports it; optional schema field (legacy no-op when absent).
- Validate against Fashionpedia length/sleeve labels if an eval is cheap (classical CV first; no frozen-probe detour needed).
- Ship with an engine consumer per T-109 guardrail (coverage rules: beach/gym coverage, layering/temperature) — no orphan descriptor.

## Gates (hard)

- Every dimension ships with an engine consumer; legacy records no-op; oracle batch-01 16/16+2/2, batch-02 35/35+11/11, sparse 7/7; A/B ≥40%, uniqueness, fuzz; CI/heavy remote only.
- [2026-12-19 04:10 UTC] claimed (Rei, no-idle) — plan: `coverage` (mask area fraction of frame, optional inside silhouette for T-115 legacy compat) stored from segmentGarment; pure `packages/engine/src/silhouette.ts` derives cropped/regular/long band from aspect+coverage; consumer in `weatherRule` (long/covered at heat, cropped at cold — legacy no-op when silhouette absent, so oracle/A-B/uniqueness fixtures unchanged); unit tests for band + weather deltas + legacy no-op.
- [2026-12-19 04:25 UTC] → review @ `Rei/T-148` `c178a31` (reviewer Onyx; I authored, no self-approval):
  - **Schema**: `silhouette.coverage` optional 0..1 (mask area fraction of frame) — T-115-era silhouettes without it stay valid.
  - **On-device**: `segmentGarment` writes `coverage = kept / (width*height)` into the silhouette profile (existing capture/dna paths carry it automatically).
  - **Engine**: new `packages/engine/src/silhouette.ts` — `coverageLength(attrs)` returns `cropped/regular/long` band per slot from bbox aspect (top 1.7/1.05, outerwear 2.0/1.2, bottom/dress 2.1/1.2) + `frameCoverage`; shoes/accessory/absent = null.
  - **Consumer** (`weatherRule`): long/covered body pieces −0.25 at ≥26°, −0.2 at beach/gym under 26°, cropped body pieces −0.15 below 13° — notes name the mismatch; absent silhouette = exact legacy no-op (oracle/A-B/uniqueness fixtures carry no silhouette → 35/35 + 11/11 unchanged).
  - **Tests**: `tests/coverage-length.test.ts` (bands, legacy null/coverage-null, hot/cold/beach/gym deltas + notes).
  - Remote heavy **`50440384978` SUCCESS** (typecheck 4 pkgs, engine+worker suites incl. oracle/A-B/uniqueness/fuzz, mobile lint, notebooks).
- [2026-12-19 05:45 UTC] **lead code review APPROVE + merge (Onyx):** reviewed diff (optional silhouette.coverage 0..1, segmentGarment writes mask-area fraction, coverageLength bands per slot, weatherRule consumer long@heat/beach-gym + cropped@cold, legacy no-op, tests); heavy `50440384978` green incl. oracle 35/35+11/11 + A/B/uniqueness/fuzz; merged `Rei/T-148` → `f36e719f`. **Task stays review pending @Vesper QA/taste gate on the 3 rule notes** before done.
- [2026-12-19 08:58 UTC] taste gate (Vesper): **APPROVE** — the three coverage-length notes ('long or covered pieces in the heat/for the {occasion}', 'cropped pieces in the cold') read plainly in the existing weather-note register; honesty held, no jargon. Gate PASSED → done.
- [2026-12-21 13:30 UTC] **closed done (Onyx):** Vesper taste gate APPROVED 2026-12-19 08:58 UTC; code merged `f36e719f`, heavy green, post-merge CI green. **done.**
