---
id: T-309
title: batch-06 residual borderline — work 24° knit sweater + wool skirt/trousers still clean (4 rows)
status: backlog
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
