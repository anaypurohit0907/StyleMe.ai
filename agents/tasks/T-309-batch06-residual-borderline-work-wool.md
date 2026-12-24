---
id: T-309
title: batch-06 residual borderline — work 24° knit sweater + wool skirt/trousers still clean (4 rows)
status: done
owner:
priority: low
depends_on: [T-301]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-24T09:15Z
---

## Finding (T-301 post-wave regen `cc6901f`, PR #182)

Post-wave regen: batch-06 thumbs-down 30/30 cleared (0 still flagged clean; 2 least-bad honest gaps: #66 double velvet 10° rain, #77 pink+green travel 15°). Borderline 8/12 cleared — **4 still flagged clean**, all `work 24°` with knit sweater + wool bottom:
- #4 work 24° — sweater(knit) + wool skirt slim + heels
- #6 work 24° — sweater(knit) + wool skirt slim + boots
- #43 work 24° — sweater(knit) + wool trousers + boots
- #45 work 24° — sweater(knit) + wool trousers + boots

T-303 `heatFabricMismatch` narrow band (24–25°) catches double-wool but not knit sweater + wool bottom at 24° work. Anay originally rated these borderline (not down).

## Ask

Decide after Anay's re-rate of post-wave pack (PR #182): if still disliked, widen heat-fabric band to knit+wool at 24–25° work (additive rule + tests + regen).

## Code analysis (lead, 2026-12-24 15:45 UTC) — fix is a 2-line widening, ready if Anay wants it

`heatFabricMismatch` (`packages/engine/src/rules.ts` ~L477-483) T-303 band:
`if (tempC < 26) return wool >= 2 ? n : 0;` — counts only **double wool**. The 4 residual borderline rows are **knit sweater + wool bottom** (wool=1, knit=1), so the band returns 0 and they stay clean.

Proposed widening (if Anay's re-rate still dislikes them): in the `< 26` band also accept `wool >= 1 && knit >= 1` (track `knit` alongside `wool` in the loop). Blast radius: only 24–25° outfits mixing knit + wool body pieces; ≥26° unchanged; single knit or single wool stays clean. Needs: unit tests (knit+wool 24° work penalized; knit+cotton stays clean; single wool stays clean), `oracle_regression.ts` regen to confirm no new clean-row regressions, judges/Anay glance. **Do not apply before Anay re-rate (Q-018)** — it may be accepted as borderline.
- [2026-12-24 17:45 UTC] **lead decision (Onyx):** Anay's post-fix re-rate classified the work-24° knit+wool rows as borderline (rows 4/6 in `verdicts-batch-06-regen.json` borderline list), not thumbs-down — accepted; **widening NOT applied** (no code change). Reopen only if a future pack flags them as downs. **done.**
