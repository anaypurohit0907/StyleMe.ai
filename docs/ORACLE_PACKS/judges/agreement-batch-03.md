# Batch-03 judge agreement matrix (T-098)

- Pack: `docs/ORACLE_PACKS/batch-03.md` — 65 rows, 4 NEW archetypes (Workwear/Weekend/Bohemian/Monochrome) × 8 NEW contexts + 7 sparse 3-piece probes.
- Judges (5 calibrated, blind descriptors-only): Rei, Wren, Sable, Marlow, Coco.
- Tally: **13 thumbs-down / 9 borderline / 43 up** (`judges/tally-batch-03.json`).
- Calibration: all five calibrated on batch-01 (≥14/16, ≤6 false downs); Coco fresh calibration 16/16, 0 false downs.

| Judge | Downs | Borderlines | Majority-down rows caught | Notes |
|---|---|---|---|---|
| Rei | 19 | 6 | 13/13 | strictest with Coco; rated before reading other batch-03 files |
| Coco | 19 | 8 | 13/13 | fresh calibration 16/16, 0 false downs |
| Wren | 13 | 8 | 11/13 | |
| Marlow | 15 | 6 | 6/13 | judged sparse probes least-bad, not empty |
| Sable | 9 | 7 | 7/13 | most lenient; all 7 sparse probes UP (probe doctrine) |

## Majority-down rows (13)

`#13-19, #41, #56-58, #64, #65`

## Fallback mapping (engine `meta.leastBadFallback`)

**12 of the 13 majority-down rows are least-bad fallback rows** (no candidate passed the preferred occasion/taste pool, so `recommend()` returned the ranked least-bad look):

- #13-14 Workwear gym 18° · #15-16 Workwear beach 32°
- #17-19 Weekend office 15° · #29 Weekend office 6° (borderline)
- #41 Weekend party 20°
- #56-57 Monochrome gym 18° · #58 Monochrome beach 32°
- #64 sparse errands 28° f3 shoes
- Sparse fallback rows: #59-62, #64

Normal-pool rows (not fallback) with majority/borderline flags: **#65** (date teal+red, 3 down/1 border), **#10** (errands 14° dressy dress + white sneakers, border), **#35/#40** (teal+tan+rust shoe stacks, border), **#43** (pink dress + brown shoes at beach 32°, border), **#45** (black dress + white sneakers at office, border), **#54** (f4 dress + f4 shoes errands 14°, border), **#63** (casual pink+green, border).

## Findings

- **F-B1 · fallback hard-ban leak (engine bug):** #14 navy f4 dress at gym (5/5 down) — `recommend()`'s least-bad retry relaxes `occasionCompatible` entirely, including the gym/beach dress ban and smart-shoes-at-gym/beach ban. Fallback must relax only band/taste preferences; keep true impossibilities (`shoeBottomCompatible`, gym/beach dress ban, smart shoes at gym/beach, user neverMix).
- **F-B2 · fallback-aware judging:** blind packs hide `meta.leastBadFallback`, so judges thumb-down least-bad picks for wrong occasion even when the wardrobe contains no fitting piece (all-f2 Weekend at office; Workwear/Monochrome at gym/beach). Mark fallback rows in judge-facing packs + rubric note ("least-bad = wardrobe gap, not engine taste error unless incoherent"); app should name the mismatch via `meta.leastBadFallback`.
- **F-B3 · soft-taste edges (normal pool):** #10 dressy dress + white sneakers at errands 14° (F-O6 sneakerDrag scope), #65 teal+red at date (loud-pair penalty not in preferred pool for date), #43 pink dress + brown shoes at 32° beach (autumnal shoe), #54 f4 dress + f4 shoes at errands 14° (cool-errands ceiling), #35/#40 teal+tan+rust-shoe stacks.
- **Strong generalization signal:** only **1 of 13** majority-down rows (#65) is a normal-pool recommendation — batch-01/batch-02 fixes held on fresh wardrobes; the rest is fallback doctrine + the F-B1 leak.

## Late judge (post-tally validation, not in official 5-judge tally)

- **Indigo** (`judges/batch-03-indigo.json`, blind): **8 down / 10 borderline** — downs #13,14,45,56,57,61,63,65 (coat-at-gym ×4, white-shoes-under-dress #45, grey-f3-at-gym #61, pink+green #63, teal+red #65). Catches 5/13 majority-down rows and flags the same failure classes with reasoned calls; lenient like Sable/Marlow. Official tally stays 5 judges (13 down / 9 borderline / 43 up).
