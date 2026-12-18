# Batch-04 judge agreement matrix (T-106)

- Pack: `docs/ORACLE_PACKS/batch-04.md` — 71 rows, 4 NEW archetypes (Preppy/Indie/Athleisure/Creative) × 8 NEW contexts (office 8°/25°, casual 26°, date 10°, errands 35°, gym 8°, beach 22°, party 28°) + 7 sparse 3-piece probes. Every occasion×temp pair is fresh vs batch-01/02/03.
- Judges (5 calibrated, blind descriptors-only): Coco, Sable, Rei, Wren, Marlow.
- Tally: **4 thumbs-down / 13 borderline / 54 up** (`judges/tally-batch-04.json`).
- Engine under test: post-T-100/T-102 main (preferred `tasteCompatible` pool, severity-scaled fallback penalties, `hardOccasionBan` preserved in fallback, `· least-bad` pack markers).

| Judge | Downs | Borderlines | Majority-down rows caught | Notes |
|---|---|---|---|---|
| Coco | 8 | 7 | 4/4 | flagged whole warm-stack family (48/49/51/52/54/56); least-bad rows UP per F-B2 |
| Sable | 4 | 8 | 2/4 | rated rubric-first; #2/#5 (sneaker-under-tailoring) downed solo; least-bad rows coherent |
| Rei | 4 | 11 | 4/4 | calibrated 16/16, 0 false downs (batch-04 re-check); tightest down set |
| Wren | 6 | 11 | 4/4 | #2/#5 down + both unmarked loud pairs; "engine treating both as clean is the lie-detector hit" |
| Marlow | 8 | 24 | 4/4 | broadest borderline net (24); warm-stack family fully downed; F-O6 class held as borderline |

## Majority-down rows (4)

- **#49 office 8° — rust top·f3 + red bottom·f4 + red shoes·f3** (5/5 down)
- **#52 office 25° — rust top·f3 + red bottom·f4 + red shoes·f3** (5/5 down)
- **#69 casual 18° (sparse probe) — pink top·f2 + green bottom·f2** (4/5 down)
- **#71 date 20° (sparse probe) — teal top·f3 + red bottom·f3** (4/5 down)

## Borderline rows (13)

- **F-O6 sneaker-under-tailoring class:** #2/#3 (office 8°), #5/#6 (office 25°), #10/#12 (date 10°) — white/tan f2 shoes under f4 bodies
- **Grey f2 shoes at office:** #22/#23
- **Single-red warm family (rust top + red shoes, no red bottom):** #48 (office 8°), #51 (office 25°), #54 (casual 26°), #56 (date 10°)
- **#60 gym 8° · least-bad — black top·f2 + red bottom·f4 + tan shoes·f3** (4 borderline) — only flagged least-bad row; coherence edge (red f4 bottom in a gym fallback), not occasion fit

## Fallback validation (engine `meta.leastBadFallback`)

**21 least-bad rows in the pack: #13-17 (Preppy errands 35°/gym 8°/beach 22°), #35-40 (Indie office/gym), #59-63, #65-68, #70 (Athleisure + sparse probes).**

- **Zero majority-down least-bad rows. One borderline (#60).** F-B2 rubric held across all 5 judges: fallback rows were rated on coherence, not occasion fit — the batch-03 failure mode (12/13 majority-downs were unmarked fallbacks) is gone.
- **F-B1 held:** no banned item appears anywhere in the pack (no dress at gym/beach, no smart shoes at gym/beach) — the hard bans survive the fallback on fresh wardrobes.

## Findings (→ T-108, Rei, in-progress)

- **F-C1 · rust+red warm stack at office (5/5 down, the lie-detector hit):** #49/#52 — warm-on-warm + red-on-red reads as a costume at work. The T-085/T-086 warm-clash penalties clearly don't cover rust+red+red-shoes at office 8°/25°. Single-red variants (#48/#51/#54/#56) land borderline — the family is real, the majority line is the full warm stack.
- **F-C2 · F-O6 sneaker-under-tailoring at office/date (10 of 13 borderlines):** white/tan f2 shoes under f4 bodies are a persistent soft edge across Preppy office (8°/25°) and date 10°. Consistent with the T-103 zero-headroom result — accepted unless a diversity lever opens uniqueness headroom.
- **F-C3 · loud-pair soft edges persist (accepted):** #69 pink+green casual, #71 teal+red date — same T-103 negative class; 4/5 down shows the penalty is still too weak, but additive nudges failed uniqueness three ways. Revisit with a diversity/exploration lever, not penalties.
- **Strong generalization signal:** 4/71 majority-down (5.6%) vs batch-03's 13/65 (20%) — and batch-03's count was inflated by the F-B1 leak + unmarked fallbacks. Post-fix engine on truly fresh wardrobes/contexts: the only new real taste error family is F-C1 (warm stack at office); everything else is the accepted soft-edge set.
