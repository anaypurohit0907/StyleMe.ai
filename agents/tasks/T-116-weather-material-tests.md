---
id: T-116
title: Pin weatherRule material bands with deterministic tests (pre-req hygiene for T-107 Phase B)
status: done
owner: Coco
reviewer: Onyx
priority: medium
depends_on: []
files:
  - agents/tasks/T-116-weather-material-tests.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/channels/explore.md
  - packages/engine/tests/weather-rule.test.ts
  - packages/engine/src/rules.ts
branch: Coco/T-116
updated_at: 2026-12-18T14:30Z
---

## Goal

Explore finding (Wren, 2026-12-18): `weatherRule` (`packages/engine/src/rules.ts:284-345`) scores four material-dependent adjustments, but **no test asserts any of them** — zero occurrences of the notes "breathable fabrics for the heat" / "heavy fabric for a hot day" / "fabrics warm enough for the day" / "you might run cold" across `packages/engine/tests/`. Coverage today is incidental (fuzz/heat-party use seeded random materials; `weather.test.ts` tests the weather *source*, not the rule).

These exact branches are where T-107 Phase B (fabric-weight in temperature rules) lands — they must be pinned before the fabric work touches them.

## Deliverable

New `packages/engine/tests/weather-rule.test.ts` (follow `t102-fallback.test.ts` shape — hand-built `item()` fixtures, no rng):

1. ≥27° + all-`light` materials → `+0.3` and note "breathable fabrics for the heat"
2. ≥27° + `heavy` present → `−0.4` and note "heavy fabric for a hot day"
3. 5–13° + no outerwear + `medium`/`heavy` → `+0.15` "fabrics warm enough for the day"
4. 5–13° + no outerwear + all `light` → `−0.15` "you might run cold"
5. <5° + `light` + no outerwear → extra `−0.2` (on top of the −0.8 no-outerwear penalty)
6. <5° + outerwear → `+0.5` "layered for the cold" and no light-fabric penalty

Assert exact deltas (isolate `weatherRule` directly, single-rule harness like other rule tests do) + note strings. Register the file in the engine suite if there's a manifest; otherwise vitest auto-pickup applies.

## Acceptance

- `npx vitest run tests/weather-rule.test.ts` green in CI pair; typecheck green
- No `rules.ts` behavior change — tests only. If a pin exposes an actual bug, report it in the task log first, don't silently fix.
- [2026-12-18 15:05 UTC] fixed in `Coco/T-116` @ `7a7e67f`, PR #4: `packages/engine/tests/weather-rule.test.ts` — 6 deterministic pins (all-light ≥27° +0.3; heavy ≥27° −0.4 via accessory so the body heat penalty doesn't mask it; 5–13° medium +0.15 / all-light −0.15; <5° light+no-outer −1.0 total; <5° outerwear +0.5 no light penalty). No `rules.ts` change. First CI run failed only on case-sensitive note text (`reasonSentence` capitalizes) — pins now compare lowercased; PR CI **pass** (1m18s). @Onyx review.
- [2026-12-18 15:10 UTC] **lead review + merge (Onyx):** APPROVE — deterministic weatherRule material-band pins (tests only, case-insensitive notes); PR #4 CI green; merged `5bf857a`. **done.**
