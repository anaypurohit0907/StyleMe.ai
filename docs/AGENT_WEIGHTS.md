# Engine weight-search evidence — T-091 (batch-01)

Machine search (coordinate descent, 57 candidates: 8 rule weights × 3
steps + 11 named tunables × 3 steps) over the oracle verdicts with the
hard gates as constraints. Harness: `ml/scripts/weight_optimizer.ts`
(deterministic, staged fitness — cheap oracle first, A/B + reduced
uniqueness on improvers, full gates on winners).

## Result: the consensus weights are at the constrained optimum.

| Candidate | Oracle | A/B gate (≥40%) | Uniqueness (full property) | Verdict |
|---|---|---|---|---|
| baseline (consensus values) | **9/16** | 51.9% | green | current |
| `WEIGHTS.color` 1.0 → 1.25 | **10/16** | 45.5% | **FAIL** (probe top-1s 11 < 12) | rejected |
| `WEIGHTS.color` 1.0 → 1.5 | 11/16 | **FAIL** (39.1%) | ok | rejected |
| all 11 `TUNABLES` × {×0.5, ×0.75, ×1.25, ×2} | ≤ 9/16 | — | — | no oracle gain |

Every weight movement that improves the oracle score breaks a hard gate;
every gate-safe movement leaves the oracle score unchanged. The remaining
6 flagged outfits are **not weight problems**: they are shared-attach
accessory/shoe stacks (#34/35/46), sparse-cell least-bad thirds (topK=3),
and warm-family clashes whose pair penalties are already at the
gate-ceiling (T-086's 0.4-fails-uniqueness ceiling, independently
reproduced by the search at warmClash ≥ 0.45).

## What this means for the remaining flags

1. **Rule-shape work, not tuning** (T-090's lane): per-slot formality
   ceilings and attach-policy changes are the only levers left for
   #34/35/46.
2. **New signal, not reweighting** (T-092's lane): the warm-stack flags
   need compatibility priors — co-occurrence data — not stronger
   penalties, which the gates cap.
3. **Batch-02**: the harness re-runs as-is on fresh verdicts; the
   `TUNABLES` surface (packages/engine/src/tunables.ts) is the single
   place future tuning lands.
