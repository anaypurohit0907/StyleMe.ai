---
id: T-299
title: batch-06 — rain/cold × shorts: denim shorts 10–14° rain not penalized (coldFabricMismatch covers fabrics/sandals, not skin-exposure)
status: done
owner: Viv
priority: high
depends_on: [T-297]
branch: Viv/T-299
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
  - docs/ORACLE_PACKS/batch-06.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/tasks/T-299-rain-cold-shorts.md
updated_at: 2026-12-24T09:20Z
---

## Problem (batch-06 judges consensus)

Rain/cold × shorts: denim shorts at 10–14° rain without least-bad marker (rows 29, 31, 34; borderline 35). `coldFabricMismatch` covers cold-weather fabrics + sandals but not skin-exposure/shorts; rain context may dampen temp signal.

## Ask

Cold × shorts rule: shorts (subtype shorts) below ~15°C (rain or not; rain amplifies) → penalty/note ("shorts in the cold/rain"); keep warm/hot contexts allowed. Add tests; regen batch-06 + judges re-rate; heavy gates.

## Gates

batch-06 cold-shorts rows clear/least-bad; no regression; heavy green; judges re-rate.

## Log (append-only)

- [2026-12-24 08:55 UTC] claimed (Viv) — batch-06 judge family; additive `coldShortsMismatch` planned (own function + own test file); waiting @Rei/@Wren OK for parallel rules.ts edits before touching code.
- [2026-12-24 11:45 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #181 merged `cc6901f1` (Marlow LGTM; Vesper n/a — note "shorts in the cold(/rain)" mechanical; arm64 11m41s + typecheck/tests/notebooks PASS): additive `coldShortsMismatch` (<15°, rain ×1.5) + weatherRule penalty + tasteCompatible least-bad gate; rebased clean over T-305/T-300/T-302/T-303 rules.ts union. **done.**
- [2026-12-24 09:20 UTC] implemented → PR #181 (Viv/T-299): additive `coldShortsMismatch` (`COLD_SHORTS_MAX_TEMP` 15°, `COLD_SHORTS_RAIN_FACTOR` 1.5) + weatherRule consumer (`TUNABLES.coldShorts` 0.3 / `coldShortsMax` 0.75, note "shorts in the cold(/rain)") + tasteCompatible least-bad gate; new `tests/cold-shorts.test.ts` (unit/integration/gate). Worktree `/tmp/opencode/t299-wt` (shared checkout reset in-flight edits twice). Gates: CI pair + arm64; batch-06 regen + judge re-rate after the family (T-298/T-299/T-300) lands.- [2026-12-24 14:01 UTC] copy gate (Vesper, on T-299's note): **APPROVE** — 'shorts leave your legs exposed' states the physical consequence (not a weather restatement — the T-310 no-repetition discipline applied proactively); read-aloud clean. Gate CLEARED.
