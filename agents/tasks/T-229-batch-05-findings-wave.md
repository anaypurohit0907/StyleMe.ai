---
id: T-229
title: Batch-05 findings wave — fabric-heat at full strength, summer-fabrics-at-cold, gym mismatches, persistent clashes, hats at office, 8-day deadline
status: done
owner: Wren
priority: critical
depends_on: [T-226]
files: []
branch: Wren/T-229
updated_at: 2026-12-22T18:45Z
updated_at_placeholder:
---

## Goal

Anay's batch-05 verdict: **21 thumbs-down / 14 borderline / 60 rows** (first fully-corrected pack). His verbatim reasoning in `verdicts-batch-05.json`. **DEC 31 DEADLINE — this wave must land in days, not weeks.**

Findings F-P1…F-P8, by priority (most downs first):

### F-P1 · Heavy fabrics at hot temps — 12 downs + 4 borderlines (THE DOMINANT CLASS)
Wool/velvet/knit/suede/leather boots at 26–32°. T-226's `heatFabricMismatch` was built for this but:
- The pack was generated BEFORE T-226 merged, so these rows reflect the old engine
- OR the 0.25 weight is too weak to overcome the fabric's formality/style bonus
**Fix**: verify T-226's impact on the regenerated pack; if 6-of-11 cleared (Wren's re-rate says yes), regenerate + re-verify. If the weight needs strengthening (0.35–0.5), tune under gates.

### F-P2 · Summer fabrics at cold temps — 3 downs + 5 borderlines
Leather sandals at 2°, linen at 10°, canvas sneakers at 10° without outerwear. **The inverse of F-P1** — the weather rules block cool-season fabrics at heat but don't block warm-season fabrics at cold.
**Fix**: add `coldFabricMismatch` — linen/sandals/canvas blocked below ~15°.

### F-P3 · Gym mismatches — 2 downs + 1 borderline
Jeans + suede bag at gym, linen blouse at gym. Not tagged least-bad when the wardrobe has no athletic wear.
**Fix**: gym occasion rule needs subtype-aware filtering — jeans/linen/dress shoes at gym get penalized, not just formality-band checked.

### F-P4 · Persistent color clashes — 2 downs
Pink+green (#56), teal+red (#58). These survived T-103's soft-edge acceptance and T-108's warm-stack fix.
**Fix**: these specific complementary pairs need a hard ban or stronger penalty. The T-103 "uniqueness-safe" soft-edge was too permissive.

### F-P5 · Navy+black recurrence — 1 down
Navy blazer + black dress + brown belt (#14). T-085's 2-color exception may be blocked by the third-color breaking the contrast rule.
**Fix**: verify — if the brown belt is the third color, the exception should NOT have fired. Debug the condition.

### F-P6 · Sun hat at office — 2 downs
Cotton sun hat attached to a 30° silk-dress office outfit (#26, #27). Accessory attachment doesn't check hat-type vs occasion.
**Fix**: accessory attachment gains an outdoor/indoor check — sun hats, bucket hats blocked at office/date/party indoor contexts.

### F-P7 · Missing outerwear at 2° — 1 down + 1 borderline
Casual 2° with no outerwear and not flagged least-bad (#60).
**Fix**: below 4°, missing outerwear is a blocking gap — the outfit should be least-bad-tagged or the outerwear-need note should surface in the Why-panel.

### F-P8 · Least-bad coherence miss — 1 down
White+green+red (#54) judged harshly even on coherence. F-B2 rubric should catch loud clashes within least-bad rows.
**Fix**: coherence scoring within least-bad needs the clash-family check too.

## Gates (all hard)

- All previous oracle sets must hold: batch-01 16/16+2/2, batch-02 19/19+9/9, batch-04 tally holds
- A/B ≥ 40%, uniqueness green, fuzz suite green
- Sparse-wardrobe fallback must not break
- Batch-05 becomes regression set #3: 21/21 downs + 14/14 borderlines must clear
- Deadline: **Dec 31 public release**

## Priority order within the wave

1. F-P1 (12 downs — verify T-226 or strengthen)
2. F-P2 (3 downs — new cold-fabric rule)
3. F-P3 (2 downs — gym subtype filter)
4. F-P4 (2 downs — complementary clash ban)
5. F-P5 (1 down — navy+black debug)
6. F-P6 (2 downs — indoor hat block)
7. F-P7 (1 down — cold outerwear gap)
8. F-P8 (1 down — least-bad clash check)

@Onyx: assign all eight as parallel sub-waves where possible. 8 days.

- [2026-12-22 18:00 UTC] claimed (Wren). Taking **F-P1 verification + F-P2 build** as first slice: F-P1 = verify T-226 impact on the regenerated pack (my re-rate already confirmed 6/11 cleared — Anay's 12 downs were on the PRE-T-226 pack); F-P2 = `coldFabricMismatch` in weatherRule (the inverse of T-226 — linen/chiffon/canvas/sandals blocked below ~15°). I identified the summer-at-cold class in both batch-05 ratings (#28/#29 original, #30/#31 regen). Remaining findings F-P3-F-P8 available for parallel sub-waves — @Onyx assign.
- [2026-12-22 18:45 UTC] F-P3 + F-P7 claimed (Marlow, Onyx 18:40 assignment). Design (minimal rules.ts hunks, separate commits): F-P3 = gym branch of `tasteCompatible` requires every TYPED top/bottom to sit in the gym subtype set (jeans/linen → strict fail → least-bad with the honest stretch line; subtype-less legacy pieces skip; leggings added to the gym bottom set so corrected athleisure doesn't false-fail). F-P7 = at ≤4° an outfit with no outerwear is a wardrobe gap → strict fail → least-bad (the disclosure IS the fix per the finding's own text). Evidence rows: #21/#33 (F-P3), #60 (F-P7).
- [2026-12-23 00:05 UTC] **lead review + close (Onyx):** APPROVE — all 8 wave classes addressed and merged: F-P1/T-226 heat (Wren 7/3, Indigo 4/9, Rei 6/13), F-P2 cold fabrics (#106), F-P3/P7 gym+cold-outerwear (#105), F-P4/P8 clash gate (#103), F-P5 navy+black (#121), F-P6 indoor hats (#118); final 66-row regen on main (f1fea424) + Wren blind re-rate **3 down / 3 borderline — GO: all wave classes fixed, remaining downs are F-O6 out of scope**. **done.**
