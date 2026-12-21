# Oracle hard-case pack (T-170)

Persistent regression set mined from every **thumbs-down / borderline** row in
the oracle packs + judge tallies, plus an optional flywheel-correction hook.
Re-run it on every rule, perception, or preprocessing change — it exists so a
pipeline artifact or soft-edge regression (like the T-113 register 0.605 →
0.881 preprocessing gap, or batch-03's gym-18° class) is caught before ship.

- **Pack:** [`pack.json`](./pack.json) — 87 outfit cases: **52 down, 35 borderline**
  - batch-01: 18 (Anay verdicts)
  - batch-02: 30 (Anay verdicts ∪ judge majority tally)
  - batch-03: 22 (judge majority tally)
  - batch-04: 17 (judge majority tally)
  - sources: 18 Anay-only, 28 Anay+judges, 41 judge-only; 0 generator-gap rows
    (rows classified `pack-generator-gap` are skipped by the builder)
- **Failure classes** (primary class + finding ids from Anay's reasoning):

| class | cases | expectation |
|---|---:|---|
| color-clash | 32 | down → penalize; borderline → soft-edge |
| heat-formality | 19 | down/borderline → numeric heat/taste penalty |
| occasion-underdressed | 11 | down → block; borderline → penalize |
| occasion-overdressed | 10 | penalize |
| shoe-body-gap (F-O6) | 7 | soft-edge (accepted T-103/F-O6) |
| party-underdressed | 5 | down → block; borderline → penalize |
| seasonal-palette (F-O5) | 2 | soft-edge |
| occasion-ban | 1 | block |

  Expectations: **10 block, 54 penalize, 23 soft-edge**. Soft-edge rows are
  documented accepted edges (F-O6 sneaker-under-tailoring, pink+green/teal+red
  loud pairs, F-O5 autumnal palette) — tracked/reported, not asserted as hard
  failures. Correction rows (`kind: "correction"`) are reported, not
  rule-evaluated.

## Case schema

Each case carries: `id` (`b<batch>-<row>`), `batch`, `row`, `context`
(`office 16°`, `leastBad` flag), `occasion`, `tempC`, normalized `descriptor`,
parsed `pieces` (`{color, slot, formality}`), `verdict`, `sources`, `votes`,
`failureClass`, `findings` (`F-O1`…), `failureReason` (Anay finding / judge
reasons), and `expectation` (`block` | `penalize` | `soft-edge` | `correction`).

## Rebuild

```bash
# from repo root — deterministic from committed verdicts/tallies/reasons
npx vite-node ml/scripts/build_hard_case_pack.ts

# include flywheel corrections when the data is present (T-126 shape
# {attr, value, embedding, at}; ml/data is gitignored so this is 0 rows in CI)
npx vite-node ml/scripts/build_hard_case_pack.ts --corrections ml/data/corrections.jsonl
```

Builder inputs: `verdicts.json`, `verdicts-batch-02.json`,
`judges/tally-batch-0{2,3,4}.json`, `judges/batch-0{2,3,4}-*.json` reasons,
`batch-01-rated.md` / `batch-02-rated.md` (for Anay-rated rows without a
tally entry), and optional corrections.

## Eval wiring

- **Every CI run:** `packages/engine/tests/hard-case-pack.test.ts` — loads the
  pack, checks coverage/schema, evaluates every case against current engine
  rules, and guards the batch-03 gym-18° regression class (`b3-13`/`b3-56`/
  `b3-57`) with a numeric-penalty assertion.
- **Heavy suite:** `.github/workflows/heavy.yml` runs
  `npx vite-node ml/scripts/hard_case_eval.ts` after `oracle_eval.ts` and
  fails on any unmet expectation.

```bash
npx vite-node ml/scripts/hard_case_eval.ts          # human summary, exit 1 on failure
npx vite-node ml/scripts/hard_case_eval.ts --json   # machine-readable summary
```

## Validation (catches a regression batch-only tests miss)

Simulated regression: gate the gym/beach taste gate in
`tasteCompatible()` + `occasionTastePenalty()` on `tempC >= 20` (so batch-03's
gym-18° rows escape with heat penalty 0 and taste penalty 0).

- **Existing batch-01/02/rule tests:** 9 files, **88/88 pass** (`oracle-batch02`,
  `oracle-color`, `sparse-wardrobe`, `weather-rule`, `heat-party`,
  `t102-fallback`, `recommend`, `coverage-length`, `occasion-smart-select`).
- **Hard-case pack:** **3 failures** — `b3-13`, `b3-56`, `b3-57`
  (`heat-formality/penalize`: `heatPen=0.00 tastePen=0.00`).

That batch-03 gym-18° regression is invisible to the batch-only suite and
caught by the pack; mutation was reverted before commit.
