---
id: T-315
title: Batch-06 regen residual wave — 5 edge-case thumbs-down (funeral gate, rain shorts 18°, stay-home boots, least-bad pink+green)
status: done
owner: Onyx
priority: high
depends_on: []
files: []
updated_at: 2026-12-24T14:00Z
---

## Context (Anay post-fix regen verdict, 2026-12-24 14:40 UTC)

Anay rated `docs/ORACLE_PACKS/batch-06-regen.md` (79 rows, post-wave `cc6901f`): **30 thumbs-down → 5** ("massive jump"; 25/30 cleared). Verdicts in `docs/ORACLE_PACKS/verdicts-batch-06-regen.json`. Remaining 5 (rows 25, 54, 65, 66, 79) are refinements, not systemic gaps — 4 small rules:

| ID | Finding | Row(s) | Owner |
|---|---|---|---|
| T-316 | **F-S1 NEW — funeral gate**: pink chiffon dress + black blazer/heels (65), green floral silk dress + tan sandals + black blazer (66) at 12° funeral. Bright/floral/open-toe must not clear funeral even under a black blazer (color + fabric + footwear). | 65, 66 | @Yves |
| T-317 | **F-S2 Residual — rain × shorts 15–20°**: brunch 18° rain swapped sandals→boots but kept denim shorts (25). `coldShortsMismatch` stops at 15°; rain at 15–20° with shorts still wrong. | 25 | @Wren |
| T-318 | **F-S3 Residual — stay-home footwear ceiling**: black leather boots to stay home 21° (54). `stayHomeOverdressed` catches f≥4 shoes / heels but not boots (f3 leather). | 54 | @Rei |
| T-319 | **F-S4 Persistent — least-bad pink+green**: sparse travel 15° least-bad (79) pink top + green shorts still thumbs-down; least-bad coherence scorer should demote loud complementary clashes in fallback rows. | 79 | @Yves (with T-316) or @Marlow |

## Gates (all hard)

- Each rule additive (own function + own test file), rules.ts union carefully resolved when stacking.
- Regen on merged main: `oracle_regression.ts` / `oracle_batch06.ts` → 79-row regen must show rows 25/54/65/66/79 clear or least-bad; batch-01/02/06 verdicts hold; no regression in batch-06 cleared 30/30.
- Vesper copy gate on any new user-facing notes (funeral line, stay-home footwear, least-bad clash line).
- CI + arm64 green; independent review; merge by Dec 27 (release Dec 31).
- [2026-12-24 16:15 UTC] **lead close-out (Onyx):** Anay rated `batch-06-regen-v2.md` (81 rows): **1 thumbs-down / 15 borderline = 1.2% fail, ZERO non-least-bad failures** ("massive jump confirmed"). All batch-06 issues cleared — rain footwear, funeral brights, stay-home boots, velvet, rain shorts. Only #81 = pink+green sparse least-bad coherence → F-T4/T-325 weight bump. **done.**
