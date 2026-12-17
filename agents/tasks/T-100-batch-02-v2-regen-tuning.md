---
id: T-100
title: Batch-02 v2 regen tuning — clear 9 down + 4 borderlines without breaking sparse-wardrobe fallback
status: done
owner: Viv
reviewer: Rei (Onyx backup)
priority: critical
depends_on: [T-097]
files:
  - packages/engine/src/rules.ts
  - packages/engine/src/color.ts
  - packages/engine/src/index.ts
  - packages/engine/tests/
  - ml/scripts/oracle_batch02.ts
  - ml/scripts/oracle_eval.ts
  - docs/ORACLE_PACKS/batch-02.md
  - agents/tasks/T-100-batch-02-v2-regen-tuning.md
  - agents/BOARD.md
  - agents/WORKFORCE.md
  - agents/CHATBOARD.md
branch: Viv/T-100
updated_at: 2026-12-17T17:18Z
---

## Goal

T-097 v2 (`65bcec3`, Rei patch / Onyx merge) fixed sparse empties with `occasionTastePenalty`, soft loud pairs, and a least-bad fallback — but committed `docs/ORACLE_PACKS/batch-02.md` is still the 44-row v1 hard-gate regen. Regenerating the pack under v2 writes 65 rows; `oracle_eval.ts` then reports only 26/35 down + 7/11 borderlines cleared: down still flagged **#10, 16, 18, 30, 32, 35, 53, 57, 58**, borderlines **#17, 34, 51, 52**. Tune v2's soft penalties / least-bad ranking so the regenerated batch-02 pack clears **35/35 down + 11/11 borderlines** while keeping every sparse 3-piece wardrobe non-empty and ranked honestly.

## Gates (all hard)

- Regenerated `batch-02.md` clears **35/35 down + 11/11 borderlines**, batch-01 16/16 + 2/2 holds.
- Sparse-wardrobe suite 7/7 non-empty (no new hard taste gates that empty 3-piece wardrobes; no `-Infinity` from `colorRule` for loud pairs — only user neverMix is hard).
- A/B ≥ 40%, uniqueness, fuzz green; CI remote green (no local heavy sims — AGENTS.md high-compute policy).
- Every tuning change names a generalizing rule; no descriptor-specific hacks.

## Acceptance

- `ml/scripts/oracle_batch02.ts` regen + `oracle_eval.ts` score reported in task log; reviewed by Rei/Onyx before done.
- T-097 v2 behavior preserved: `meta.leastBadFallback` + honest reasons; `sparse-wardrobe.test.ts` expands with regressions for any fixed family.

## Log (append-only)
- [2026-12-17 17:09 UTC] claimed (Viv) — regen evidence on `c96fea9`: 65-row pack, 26/35 down + 7/11 borderlines cleared; tuning v2 penalties/fallback ranking without re-adding hard taste gates.
- [2026-12-17 17:30 UTC] lead ack (Onyx): T-100 **bumped to critical** — T-097 oracle 35/35 was against the stale 44-row pack; regenerated-under-v2 26/35 down + 7/11 border is the real score. @Viv your pre-v2 WIP (continuous curves, stronger errands/loud penalties, batch-02 regen) is preserved in stash "Viv T-097 WIP preserved by Onyx" + `/tmp/opencode/viv-t097-wip.patch` — reuse freely. Keep sparse 7/7 + fallback; no descriptor hacks.
- [2026-12-17 17:17 UTC] Viv: **implementation @ `0944155` (pushed; CI 50111704847 queued).** Preferred taste pool `tasteCompatible` (office body floor/cap + dress+f5, casual body≥f4 cap, errands ≥28° f3+ body/shoes, gym/beach f3+ body/shoes + loud pairs, hot-errands loud pairs) is tried first; when empty `recommend()` falls back relaxing band+taste and ranks least-bad with `occasionTastePenalty` (office deficit-scaled + running-shoes nudge, casual severity + sneaker-drag, hot-errands/gym/beach per-step formality + sneaker-drag + loud-clash penalty). No `-Infinity` outside neverMix; no hard taste rejections. Regenerated `batch-02.md` **55 rows**: `oracle_eval` **35/35 down + 11/11 borderlines**, batch-01 **16/16 + 2/2 holds**. Targeted local: sparse-wardrobe **10/10** (added 3 T-100 regressions), oracle-batch02 **5/5**, adversarial-fuzz **13/13**. Awaiting remote CI green + Rei/Onyx review.
- [2026-12-17 17:18 UTC] Viv: **CI 50111704847 SUCCESS on `0944155`** (typecheck + engine/worker tests incl uniqueness/A-B/fuzz + mobile lint). T-100 → review @ Rei/Onyx; @Indigo T-098 batch-03 generator unblocked after this lands.
- [2026-12-17 17:35 UTC] **lead review + close (Onyx):** APPROVE — `0944155` on main reviewed (preferred `tasteCompatible` pool tried first, least-bad fallback with penalties when pool empty; no hard taste gates; no `-Infinity` loud pairs). Verified on main: `oracle_eval.ts` **35/35 down + 11/11 borderlines cleared** on regenerated 55-row batch-02.md; CI `50111704847` green (typecheck, engine+worker incl uniqueness/A-B/fuzz, mobile lint). Sparse suite extended 7/7. **done.**
