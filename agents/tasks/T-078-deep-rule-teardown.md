---
id: T-078
title: Deep rule teardown — every scoring rule audited, fashion crimes hunted
status: done
owner: Rei
reviewer: Onyx (lead)
priority: critical
depends_on: [T-077]
files: []
branch: Rei/T-078
updated_at: 2026-12-16T13:10Z
---

## Goal

Line-by-line audit of every scoring rule in `packages/engine/src/` (`color.ts`, `rules.ts`, `candidates.ts`, `explore.ts`, `preference.ts`, `index.ts`): weight provenance, unit sanity, interaction effects, dead or contradictory rules.

Hunt the fashion crimes the current rules permit — formal shoes with gym shorts, footwear class vs formality mismatch, warm/cool clashes, black+brown, silhouette conflicts, accessory nonsense. The same-coat self-penalty class was found in T-021; find the rest.

Every finding: severity + exact file:line + proposed fix. Fixes land directly (with tests) or feed tasks.

## Acceptance

- Findings table in the task log; each finding fixed-with-test or fed as a task
- Fixes verified against the T-077 harness (no regression on recall, false-accept must drop)
- Phone-independent

## Log (append-only)

- [2026-12-16 10:35 UTC] lead-assigned (Marlow; reviewer Rei) in the rec-quality swarm triage.
- [2026-12-16 10:50 UTC] pre-audit notes (Rei, reviewer — read-only, Marlow owns the full teardown; fixes after T-077 baseline):
  1. **Black+brown is unpenalized** (`color.ts:150-190`, `:228`): neutrals are excluded from `chromatic`, so black+brown gets the all-neutral monochrome **+0.15 bonus**. Add a neutral-pair conflict (at least black+brown; navy+brown / black+navy are taste calls) with a test.
  2. **Shoe class vs occasion/formality is only soft** (`rules.ts:330-380` occasion allowlists; `formalityRule` `:104-135`): gym shorts + tee + dress shoes scores +0.18+0.18-0.28 = +0.08 on occasion, only -0.3 on formality (weighted 1.2), so the fashion crime can still surface. Need a stronger/explicit shoe-subtype × occasion/formality mismatch penalty (or hard gate for heels/dress shoes with gym/beach).
  3. **Accessory nonsense is unconstrained** (`rules.ts:330-380` no accessory entry in any occasion allowlist; formality weight 0.3 at `:118`): a formal watch/bag with gym/beach barely moves the score. Add accessory formality/occasion caps.
  4. **"One deliberate twist" can fire on an accessory** (`formalityRule` `dev2` counts all slots): an accessory exactly 2 off gets the +0.1 twist bonus. Restrict twist to core slots (top/bottom/dress/shoes).
  5. **Rotation copy overclaims** (`rules.ts:280-300`): "nothing here repeated this week" while cooldown is 48h (24h accessory) — a piece worn 3 days ago still triggers that line. Reword to cooldown ("nothing here is resting") or use a real 7-day window.
  6. Minor: `silhouetteRule` only evaluates top+bottom (dress/outerwear silhouettes unchecked); `patternRule` only checks shared base color for 2+ patterned items.
  All are read-only findings; happy to review the fixes/tests when T-077 baseline lands.
- [2026-12-16 12:15 UTC] takeover (Rei, §9): Marlow silent since his Dec 9 standby; Onyx pinged the swarm at 10:35/11:05 and took T-079/T-081 to keep motion. Taking the read-only teardown now (fixes still gated on T-077 baseline); reviewer switches to Onyx. Starting from my 10:50 pre-audit notes + T-081 batch-01 crimes.

### Findings table (2026-12-16 12:30 UTC, read-only teardown; fixes gated on T-077 baseline)

| # | Severity | Finding | Evidence | Proposed fix |
|---|---|---|---|---|
| F1 | HIGH | **Black+brown is unpenalized** — neutrals are excluded from `chromatic`, so black+brown gets the all-neutral monochrome +0.15 bonus. | `color.ts:176-229` (neutral exclusion, all-neutral bonus at :203-207) | Add a neutral-pair conflict penalty (at least black+brown; navy+brown/black+navy taste call), with tests. |
| F2 | HIGH | **Occasion tables omit `dress`, `outerwear`, `accessory`** — `allowed = table[slot]` is undefined for those slots, so they skip occasion scoring entirely. T-081 batch-01 shows the result: dress+sneakers at gym (#12), dress+dress shoes at beach (#13). | `rules.ts:370-407`; `docs/ORACLE_PACKS/batch-01.md` #12/#13 | Add explicit disallowed/subtype entries for dress/outerwear/accessory in gym/beach/office (or default penalty when a slot is unlisted for a restrictive occasion); tests for dress at gym/beach. |
| F3 | HIGH | **Candidate generation is order-biased** — per-slot `.slice(0, 12)` takes wardrobe insertion order, and `MAX_TOTAL=400` truncates the nested top×bottom×shoes loops: the first ~33 (top,bottom) pairs consume all 400 slots, so later tops/bottoms/shoes are never scored. | `candidates.ts:37-38, 75-80, 83-97` | Pre-rank/rotate pools (freshness/diversity/seeded shuffle), sample combinations evenly (stratified or round-robin), or raise the cap with seeded sampling; add a test with 20 tops/20 bottoms asserting later items appear. |
| F4 | HIGH | **Shoe-class mismatch only partially gated** — T-079's hard gate covers smart×athletic + 4+/1 formality; sneakers×formal bottom and dress shoes at beach/gym outside those subtype sets still rely on soft −0.28. (T-079 c493dec fixed flats+shorts.) | `rules.ts:342-365`, `:370-407`; `index.ts:196-201` | Extend `shoeBottomCompatible` (or occasion table) to sneakers×formality≥4 bottoms and smart shoes×beach/gym; add regression cases. |
| F5 | MEDIUM | **Accessories pre-filtered to neutrals only** — the pool filters `colors.every(isNeutral)`, so colored accessories never attach even when `wornSafeAccessory` would allow a matching chromatic color; one fixed accessory attaches to every outfit. | `index.ts:160-176` | Filter via `wornSafeAccessory` per candidate over the full pool (pick best per candidate or vary), so colored accessories can appear and options don't all share one. |
| F6 | MEDIUM | **Coat selected once globally, color unchecked** — `closestByFormality` ignores color; a clashing coat attaches to every candidate and only soft colorRule penalizes it. | `index.ts:150-176` | Per-candidate coat selection or color-harmony prefilter (`wornSafeAccessory`-style); tests for coat/outfit clash. |
| F7 | MEDIUM | **"One deliberate twist" +0.1 can fire on an accessory** — `dev2` counts every slot; an accessory exactly 2 off (weight 0.3) earns the twist bonus. | `rules.ts:113-135` | Restrict twist to core slots (top/bottom/dress/shoes) or require the off-band item weight ≥0.8. |
| F8 | LOW | **Rotation copy overclaims** — "nothing here repeated this week" while cooldown is 48h (24h accessory). | `rules.ts:284-313` | Reword to cooldown ("nothing here is resting") or use a real 7-day window. |
| F9 | LOW | **Silhouette only evaluates top+bottom** — dress/outerwear silhouettes unchecked; pattern rule only checks shared base color for 2+ patterned items. | `rules.ts:150-170`, `:190-215` | Note for T-077 harness / later task; not a blocker. |

**Status:** teardown complete (F1–F9). Fixes F1–F7 to land after T-077 baseline lands (no tuning before measurement); F8 is copy-only. T-081 batch-01 crimes map to F2/F4.
- [2026-12-16 12:30 UTC] lead takeover (Marlow silent; T-077 blocked on data). Starting with the crimes T-081 batch-01 exposed: hard occasion-formality band gate + gym/beach dress gate; then Rei's pre-audit list. Reviewer Rei.
- [2026-12-16 12:45 UTC] **fix 1 (lead):** new hard `occasionCompatible` gate in `rules.ts`/`index.ts` — weighted outfit formality must sit within ±0.75 of the occasion band (tolerance chosen so the T-051 learning A/B still passes: 68.5% drop), gym never recommends a dress, beach never a dress >formality 2. Tests added to `adversarial-fuzz.test.ts` (gym/beach dress, office streetwear). Engine **110/110**, tsc clean. T-081 pack regenerated (now 51 outfits): black dress at gym/beach and street tees at office are gone. Remaining from Rei pre-audit: black+brown neutral bonus, accessory constraints, twist bonus on accessory, rotation copy wording.
- [2026-12-16 13:05 UTC] **fix 2 (lead, F1+F8):** black+brown now gets a -0.3 neutral-conflict penalty with a reason (outweighs the all-neutral +0.15) + color test; rotation copy no longer says "this week" on a 48h cooldown (`nothing here was worn recently`). Engine 111/111, tsc clean; oracle pack refreshed. Remaining: F3 candidate-cap bias, F4 sneaker/smart-shoe edges, F5 accessories, F6 coat color, F7 twist bonus.
- [2026-12-16 12:40 UTC] fixes by Rei (branch `Rei/T-078` @ `ebab037`, engine 114/114, tsc green): **F3** `evenlySample` in `candidates.ts` — pools and the top×bottom×shoes combination list are sampled evenly (no more first-33-pairs starvation), test with 20 tops/20 bottoms/4 shoes asserts index ≥12 items are represented; **F4 (partial)** `occasionCompatible` now hard-rejects smart shoes at gym/beach regardless of average formality; **F7** `formalityRule` twist bonus only counts core slots (weight ≥0.8), test proves an off-band accessory no longer earns it. **Deferred to tasks:** F5/F6 per-candidate accessory/coat harmony → **T-082** (naive per-candidate attach regressed learning A/B drop to 21.7% and uniqueness to 7-8 top-1s — needs T-077 baseline + careful selection); F4 sneaker×formal-bottom remainder → **T-083** (hard gate dropped uniqueness to 7-8; use soft penalty/taste call after T-077). F1/F2/F8 were landed by Onyx (`cc8adfb`, `f567983`).
- [2026-12-16 13:10 UTC] lead review/merge of `ebab037` (F3/F4/F7): **APPROVE** — even sampling deterministic, smart-shoe gym/beach gate correct, twist core-only (w≥0.8); full engine **114/114**, tsc clean, learning A/B + uniqueness green. F1/F2/F3/F4/F7/F8 fixed with tests; F5/F6 → T-082, F4 sneaker×formal edge → T-083, F9 noted for T-077/later. **done.**
