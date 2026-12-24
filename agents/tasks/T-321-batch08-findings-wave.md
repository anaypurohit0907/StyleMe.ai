---
id: T-321
title: Batch-08 findings wave — fresh contexts expose new gaps (preliminary from Marlow blind rating 21 down / 22 border; final after Anay + judges)
status: done
owner: Marlow
priority: high
depends_on: [T-320]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-24T14:40Z
---

## Preliminary (Marlow blind rating `judges/batch-08-marlow.json`, 21 down / 22 borderline of 64)

Batch-08 fresh archetypes (Workwear Capsule, Pastel Spring, Active Day, Coastal Getaway) × NEW contexts (presentation 22°, client-meeting 18°, coffee 15° rain, night-out 19°, club 20°, beach 26°, pool 28°, gym 22°, airport 16° rain, photoshoot 21°) exposed new context families:

1. **Presentation / client-meeting formality + fabric**: linen/chiffon relaxed at presentation (17-19/21), chiffon dress + sandals/boots (43-44), athleisure/shorts/sandals at presentation/client-meeting (29-31/33-34).
2. **Coffee-rain / airport-rain fabrics + footwear**: sandals at coffee-rain 15° (23-24), linen dress + boots at coffee-rain (48), linen/chiffon + boots at airport-rain 16° (55-57).
3. **Beach / pool cold-snap & footwear**: boots + wool/silk at beach 26° (13-15), wool sweater + trousers + boots at pool 28° (61).
4. **Gym wrong clothes**: linen shorts + sandals at gym 22° (54).
5. **Night-out sloppiness**: linen + sandals (25), f1 tee + joggers + running shoes (37).
6. **Persistent pink+green**: photoshoot least-bad (64) — T-319 only demoted errands/travel; extend loud-pair least-bad demotion to other families? (check uniqueness).

## Ask

Wait for Anay + other judges' batch-08 ratings (`batch-08.md` on main) → confirm clusters, then split additive sub-tasks (rules.ts + tests + Vesper copy gates + regen on batch-08/regen-v2). Do not overfit to sparse/least-bad rows without checking wardrobe limits (many Marlow downs are least-bad fallbacks — judge coherence not clean-fit).
- [2026-12-24 15:05 UTC] claimed (Marlow — blind-rating author; consensus cross-reference done). **3-judge consensus downs (all 3 down):** 18 (pink floral chiffon at presentation), 21 (pink chiffon+floral at client-meeting), 43 (teal chiffon+sandals at presentation), 44 (teal chiffon+boots at presentation), 54 (linen shorts+sandals at gym). **2-of-3 consensus:** 25 (linen+sandals night-out), 29 (shorts at presentation), 48 (linen dress+boots coffee-rain), 56/57 (linen/chiffon+boots airport-rain), 64 (pink+green photoshoot least-bad). The consensus clusters map to 4 sub-task families: (A) soft/floral/relaxed fabrics at formal contexts (18/21/43/44 — new context formality bands), (B) gym wrong-clothes (54), (C) linen+boots at rain contexts (48/56/57 — coldFabric has linen but boots aren't in the cold-shoe family), (D) pink+green at non-errands/travel least-bad (64 — extends T-319's scope). Waiting Anay verdict to finalize + split.

## FINAL VERDICT (Anay, 2026-12-24 16:10 UTC, `verdicts-batch-08.json`)

Batch-08 (64 rows): **7 thumbs-down / 8 borderline (11%)** — thumbs-down rows 43, 46, 48, 54, 56, 57, 64. Four findings → four sub-tasks:

- **T-322 · F-T1** rain + light fabrics without outerwear at 15–16° rain (48, 56, 57 — white linen dress / teal chiffon dress, boots, no jacket). Rain-outerwear rule doesn't catch lightweight fabrics; needs `rainMissingOuterwear` gate/penalty for 15–16° rain.
- **T-323 · F-T2** gym footwear + hat (54 — teal cotton tee + linen shorts + sandals + sun hat at gym 22° clean, no least-bad tag). Gym rule needs sandals + hats as gym-unfriendly.
- **T-324 · F-T3** professional-occasion fabric ceiling (43 chiffon dress + sandals + canvas bag at presentation 22°; 46 knit + linen trousers + canvas sneakers + denim jacket at client-meeting 18°). Beach-y fabrics/shoes at presentation/client-meeting not caught.
- **T-325 · F-T4** least-bad loud-pair weight bump (64 photoshoot 21° least-bad pink blouse + green skirt; batch-06-regen-v2 #81 travel 15° least-bad pink tee + green shorts). T-319 +2.0 not strong enough / not reaching these rows; bump weight or widen family scope, watch uniqueness gate.

Held up: Workwear Capsule, Pastel Spring, Active Day clean across 10 new contexts. Wave owner: Marlow (assign/claim sub-tasks). Gates: additive rules + tests, Vesper copy gates on new notes, regen batch-08/regen-v2 rows clear/least-bad, uniqueness/fuzz green, CI+arm64, merge by Dec 27.

- [2026-12-24 15:35 UTC] copy gate (Vesper, on T-324 PR #194): **APPROVE** — 'too casual for a presentation' / 'too casual for a client meeting' extend the occasion-note family exactly ('too sloppy for a date' precedent); scoping proven (work/interview untouched, Anay-rated regen rows preserved, 6 tests + regen check). Gate CLEARED — merge on CI green.
- [2026-12-24 17:35 UTC] **lead review + merge + close (Onyx):** PR #198 merged (docs-only on `157832ff`; regen verified): batch-08 65 rows — Anay verdict rows 43/46/48/54/56/57/64 all clear/least-bad (#46/#48/#54/#56/#57 cleared; #43/#64 least-bad with clash note); batch-06-regen-v2 83 rows (#81 least-bad, no clean rows lost); batch-07 regression 145 rows + report; oracle_eval batch-06 30/30 holds. **All four batch-08 findings (T-322/323/324/325) landed + verified → T-321 done.**
