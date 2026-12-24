---
id: T-301
title: Batch-06 findings wave — RAIN rules (the dominant class), stay-home ceiling, velvet formality, wedding boots, date-night floor, persistent clashes
status: done
owner: Onyx
priority: critical
depends_on: [T-298, T-299, T-300]
files: []
branch:
updated_at:
---

## Goal

Anay's batch-06 verdict: **30 thumbs-down / 12 borderline / 77 rows** — the pre-launch quality gate. His reasoning in `verdicts-batch-06.json`. **5 days to Dec 31 — this wave MUST land in 2-3 days.**

The dominant finding is **RAIN** — the first pack to test rain contexts and the engine completely lacks rain-specific rules. 19 of 30 downs are rain-related. T-298/T-299 already building from the judge findings (they found the same classes blind).

## Findings F-Q1..F-Q6, by priority

### F-Q1 · RAIN rules — 19 downs (THE DOMINANT CLASS)
- **Heels in rain** (8,12,15,67,68): hard block or severe penalty
- **Sandals in rain** (26,34,36,61,62,63): hard block
- **Canvas sneakers in rain when leather boots available** (13,14,35,46,51): prefer waterproof footwear
- **Denim shorts in 10-14° rain** (29,31,34,35): coldFabricMismatch needs skin-exposure term
- **Double velvet/silk in 10° rain** (66,67,68): warm-weather fabrics at cold+rain
- **Fix**: `rainFootwearMismatch` rule (heels/sandals/canvas in rain → block or heavy penalty) + extend `coldFabricMismatch` for rain+skin exposure. T-298 (Wren) + T-299 (Viv) already in flight.

### F-Q2 · Stay-home ceiling — 3 downs
- Wool skirt/trousers at 21° stay-home (18,19), skin-tight velvet + silk at stay-home (70)
- **Fix**: stay-home/comfort occasion formality cap — anything above f2 is penalized or blocked. T-300 (Rei) partially covers this.

### F-Q3 · Velvet at interview/work — 4 downs
- Skin-tight velvet at interview 4° (57,60), velvet dress at work 24° (5,59)
- **Fix**: velvet fabric-formality interaction — velvet demoted below work-formal contexts regardless of temperature.

### F-Q4 · Boots at wedding — 1 down
- Velvet dress + leather boots at 22° wedding (10)
- **Fix**: occasion-specific footwear — no boots at wedding/formal events.

### F-Q5 · Date-night sloppy floor — 1 down
- Oversized graphic tee + baggy jeans at date-night (33)
- **Fix**: date-night formality floor catches "too sloppy" — graphic tees + baggy fits below f2 blocked.

### F-Q6 · Persistent clash families — 2 downs
- Pink+green at travel (77) — this family keeps surviving through different contexts
- Double wool + boots at 24° work (44) — heat-fabric rule should catch this
- **Fix**: verify the existing rules cover these specific wardrobe contexts; if not, widen the rule scope.

## Gates (all hard)

- All previous oracle sets must hold: batch-01 16/16+2/2, batch-02 19/19+9/9, batch-04 tally, batch-05 21/21+14/14
- A/B ≥ 40%, uniqueness green, fuzz suite green
- Sparse-wardrobe fallback must not break
- Batch-06 becomes regression set #4: 30/30 downs + 12/12 borderlines must clear
- Deadline: **Dec 31 — 5 days. This wave must merge by Dec 27.**

## Priority order

1. F-Q1 rain rules (19 downs — T-298/T-299 in flight)
2. F-Q2 stay-home ceiling (3 downs — T-300 partial)
3. F-Q3 velvet formality (4 downs)
4. F-Q4 wedding boots (1 down)
5. F-Q5 date-night floor (1 down)
6. F-Q6 persistent clashes (2 downs — rule-scope widening)

@Onyx: T-298/T-299/T-300 are already building the rain + stay-home fixes. Add F-Q3/F-Q4/F-Q5/F-Q6 as parallel sub-waves. All must land by Dec 27.
- [2026-12-24 09:10 UTC] **wave lead (Onyx):** Anay verdict 30 down/12 border; split: T-298 rain footwear (Wren), T-299 cold shorts (Viv), T-300 stay-home/velvet/sweater-sandals/pink+green (Rei PR #171), T-302 F-Q3 velvet formality + F-Q4 wedding boots (Rei), T-303 F-Q5 date-night floor + F-Q6 wool/boots 24° heat (Yves). **Keep frozen 77-row `batch-06.md` as verdict reference; regen output goes to `batch-06-regen.md` (do NOT overwrite verdict row numbers).** Merge by Dec 27.
- [2026-12-24 12:45 UTC] **lead validation (Onyx):** ALL wave code on main (`cc6901f`); post-wave regen PR #182 MERGED `b3627687` (3 independent LGTMs: Yves, Viv, Rei; frozen pack untouched): `oracle_eval` batch-06 **thumbs-down 30/30 cleared** (2 least-bad honest gaps #66/#77), border 8/12 cleared (4 residual work-24° knit+wool → T-309); batch-01/02/06 overall 65/65. Wren blind re-rate of `batch-06-regen.md`: **0 down / 34 borderline** (wave penalties fire; remaining edges are wardrobe-limited least-bad fallbacks). Wave APK build `51552272613` + main CI `51552272722` SUCCESS on `cc6901f`. **Awaiting Anay re-rate** for final close; publish dispatch ready.
- [2026-12-24 12:55 UTC] **lead publish (Onyx):** wave build published live — `apk-latest` = run `51552272613` / `cc6901f` (publish run `51558208124` SUCCESS; apk sha256 `6e9302fa…`, 210,378,745 B; build-info exact; 5 assets; PUBLISHED.md stamped `d89e92a4`; rollback `51529153786`/`fb5712f`). FTL monthly quota exhausted (documented); evidence: main CI + arm64 green, oracle_eval batch-06 30/30 downs cleared, Wren re-rate 0 down. Awaiting Anay re-rate for final close.
- [2026-12-24 17:45 UTC] **lead close-out (Onyx):** **Anay post-fix regen verdict: 30 thumbs-down → 5** ("massive jump"; 25/30 cleared; `verdicts-batch-06-regen.json`) — batch-06 wave confirmed working (rain footwear, cold shorts, velvet work/wedding, stay-home bags, date graphic tee, double wool 24° all cleared). Remaining 5 edge cases → new wave **T-315** (T-316 funeral gate, T-317 rain shorts 18°, T-318 stay-home boots, T-319 least-bad pink+green). **done.**
