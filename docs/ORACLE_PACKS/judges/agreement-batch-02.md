# Batch-02 agreement matrix — ensemble judges vs Anay (T-093)

Ground truth: `docs/ORACLE_PACKS/verdicts-batch-02.json` (Anay via Coco relay, 62-row post-T-090 pack): **19 thumbs-down, 9 borderline**.
Judge files: `batch-02-{marlow,sable,viv,wren,rei}.json` (all re-rated blind on the regenerated 62-row pack; all calibrated 16/16 on batch-01).

| Judge | down | border | caught/19 | false downs | recall | precision | binary acc | F1 | exact 3-way |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Rei | 16 | 5 | 15 | 1 | 0.79 | 0.94 | 0.92 | 0.86 | 51/62 |
| Wren | 17 | 4 | 13 | 4 | 0.68 | 0.76 | 0.84 | 0.72 | 46/62 |
| Marlow | 14 | 6 | 12 | 2 | 0.63 | 0.86 | 0.85 | 0.73 | 44/62 |
| Viv | 12 | 6 | 11 | 1 | 0.58 | 0.92 | 0.85 | 0.71 | 46/62 |
| Sable | 12 | 12 | 10 | 2 | 0.53 | 0.83 | 0.82 | 0.65 | 45/62 |
| **Ensemble (5, majority)** | **13** | **9** | **13** | **0** | **0.68** | **1.00** | **0.90** | — | — |

## Ensemble verdict vs Anay

- Ensemble down (13): 10, 15, 16, 25, 27, 29, 31, 32, 33, 40, 53, 57, 58 — **all 13 are Anay thumbs-down** (precision 100%).
- Ensemble misses (6 Anay-down rows): 3, 18, 28, 30, 35, 50.
- Ensemble borderline (9): 6, 17, 18, 28, 30, 34, 38, 50, 52.
- No row was majority-DOWN that Anay rated up/borderline — the ensemble is **conservative**, not noisy.

## Why the misses (judge votes on Anay-down rows the ensemble did not majority-down)

| Row | Outfit | Votes (M/S/V/W/R) | Read |
|---|---|---|---|
| 3 | navy coat over black dress + black acc | B/U/U/B/U | Judges under-call navy+black (F-N5); only 2 borderline, no majority |
| 18 | grey f3 top at beach 28 | U/B/B/B/D | Borderline majority; only Rei down (beach f3 top) |
| 28 | orange top + green bottom + tan/brown, errands 28 | B/B/B/B/D | Borderline majority; warm+green loud clash under-called |
| 30 | yellow+green gym + f3 accessory | D/B/U/U/D | Split: 2 down, 1 border |
| 35 | all-f2 black sporty at office 12 | U/B/D/U/U | Occasion floor is subtle; only Viv down |
| 50 | black f5 dress + tan f3 shoes at office | U/B/B/U/B | Formality gap; 0 down, 3 border |

## Takeaways

1. **Ensemble majority-down is high-trust**: 100% precision against Anay on fresh batch-02 — majority-down findings are engine-real, not judge noise.
2. **Recall is the gap (68%)**: blind judges under-call the same subtle families Anay catches (navy+black, occasion-floor underdress, formality gaps, warm/green loud pairs). Ensemble borderline rows are the "look closer" queue; T-097 should treat Anay's 19 down as regression set 2 and use ensemble majority-down as the generalization check.
3. **Batch-01 calibration did not transfer to blind recall**: all judges hit 16/16 on batch-01 (verdicts were ambient team knowledge), but blind batch-02 recall ranged 53–79%. The fresh pack is the real judge test — keep batch-02 verdicts as the calibration set for Tier 2 Gemini too.
4. **False downs are few and specific**: Marlow 22,38; Sable 51,52; Viv 34; Wren 6,38,41,52; Rei 17 — mostly occasion/formality judgment edges, worth a taste-consensus pass if a rule targets them.

_Reproduce: `npx vite-node ml/scripts/judge_kit.ts tally docs/ORACLE_PACKS/batch-02.md docs/ORACLE_PACKS/judges/batch-02-{marlow,sable,viv,wren,rei}.json --out docs/ORACLE_PACKS/judges/tally-batch-02.json`_
