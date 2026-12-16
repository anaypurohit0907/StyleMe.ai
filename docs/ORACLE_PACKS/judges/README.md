# Judge ratings (T-093)

One JSON per judge per batch, named `batch-01-<name>.json` (calibration) and
`batch-02-<name>.json` (blind fresh-pack rating). Schema + rubric live in
`docs/ORACLE_PACKS/JUDGE_PROTOCOL.md`.

```bash
# calibration gate (>=14/16 reproduced, <=6 false downs on clean rows)
npx vite-node ml/scripts/judge_kit.ts calibration docs/ORACLE_PACKS/judges/batch-01-<name>.json

# majority tally for batch 02
npx vite-node ml/scripts/judge_kit.ts tally docs/ORACLE_PACKS/batch-02.md \
  docs/ORACLE_PACKS/judges/batch-02-*.json --out docs/ORACLE_PACKS/judges/tally-batch-02.json
```

Rate blind: do not read other judges' files or chat opinions before submitting
your own JSON. Anay's batch-01 verdicts (`verdicts.json`) are the calibration
ground truth; his taste wins any disagreement (log the reason).
