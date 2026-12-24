# Judge ratings (T-093)

One JSON per judge per batch, named `batch-01-<name>.json` (calibration) and
`batch-02-<name>.json` (blind fresh-pack rating). Schema + rubric live in
`docs/ORACLE_PACKS/JUDGE_PROTOCOL.md`.

```bash
# calibration gate (>=14/16 reproduced, <=6 false downs on clean rows)
npx vite-node ml/scripts/judge_kit.ts calibration docs/ORACLE_PACKS/judges/batch-01-<name>.json

# majority tally for a batch (4 judges → consensusDown_3of4 / consensusBorder_3of4)
npx vite-node ml/scripts/judge_kit.ts tally docs/ORACLE_PACKS/batch-02.md \
  docs/ORACLE_PACKS/judges/batch-02-*.json --out docs/ORACLE_PACKS/judges/tally-batch-02.json
```

Tally output schema (canonical from batch-09 on; T-328): `batch`, `judges`,
`counts` (per-judge `{down, border}`), `consensusDown_<need>of<N>`
(down votes >= need), `consensusBorder_<need>of<N>` (borderline votes >= need),
`anyJudgeDown`, and `perJudge` (`{down, border}` arrays), where
`need = floor(N/2)+1` (4 judges → 3of4). `readJudge` accepts legacy aliases
(`down` for `thumbsDown`, string `batch`, `task: "batch-09"`). Legacy
`tally-batch-02..04.json` files
keep the old `thumbsDown/borderline/perRow` shape consumed by
`build_hard_case_pack.ts`; they are not regenerated.

Rate blind: do not read other judges' files or chat opinions before submitting
your own JSON. Anay's batch-01 verdicts (`verdicts.json`) are the calibration
ground truth; his taste wins any disagreement (log the reason).
