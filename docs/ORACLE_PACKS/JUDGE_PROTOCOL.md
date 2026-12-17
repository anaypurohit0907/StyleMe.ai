# Automated-oracle judge protocol (T-093)

Anay is no longer scoring packs (order 2026-12-16 21:38 UTC). The thumb loop
runs on an **agent-ensemble judge** (Tier 1) and, once a `GEMINI_API_KEY` is
available, a **descriptor-only Gemini judge** (Tier 2). Both must pass the
same calibration gate before their ratings count.

## Calibration rubric (Anay's taste, from his verbatim batch-01 reasoning)

Rate each outfit as **you would wear it for that context** — thumbs-down only
for "this looks wrong together / wrong for the occasion", not "I'd style it
differently". The five failure families he named:

- **F-O1 heat × formality:** f3+ pieces (especially shoes, accessories, tops,
  bottoms) don't belong at gym 24° or beach 30°; heavy/autumnal palettes at
  beach heat read wrong even when formality fits.
- **F-O2 party formality floor:** f2 shoes (white sneakers) under an f4 dress
  or f4 top + f4 trousers reads like daytime errands, not a 14° party. Party
  is a floor, not a symmetric band.
- **F-O3 navy + black:** a two-color navy+black outfit (navy coat over black
  dress, all-black shoes/accessories) reads as an accidental dark mismatch;
  with a third color (white/cream) it can read as deliberate contrast.
- **F-O4 warm clash families:** rust+yellow ("ketchup and mustard"), orange+red,
  multi-warm stacks, pink+green loud complements; a red-shoe "pop" over a cool
  base (teal/navy, teal/green) is jarring, not cohesive.
- **F-O5 season weight at temperature:** rust/grey/black at 30° beach feels
  too heavy/autumnal even if formality numbers work.

Borderline = "would not thumb-down but would hesitate / fix one piece".
Everything else = thumbs-up.

**Least-bad fallback rows (T-102 F-B2):** a row whose Context is marked
`· least-bad` came from `recommend()`'s fallback pool — the wardrobe has no
candidate that passes the occasion's formality/color preferences (e.g.
Workwear asked for gym, Weekend asked for office). For these rows judge
**internal coherence** (do the pieces go together?) rather than occasion fit:
a coherent least-bad look is a wardrobe gap, not an engine taste error. Only
flag a least-bad row if the pieces themselves clash or it violates a true
impossibility (e.g. formal dress at gym).

## Output format (JSON)

Save as `docs/ORACLE_PACKS/judges/batch-01-<name>.json` (calibration) and
`docs/ORACLE_PACKS/judges/batch-02-<name>.json` (fresh pack):

```json
{
  "judge": "Rei",
  "batch": 1,
  "thumbsDown": [3, 10, 11],
  "borderline": [19, 21],
  "reasons": { "36": "why I missed this one (required for calibration misses)" }
}
```

- `thumbsDown` / `borderline`: row numbers from the pack (integers, 1-based).
- `reasons`: required for every batch-01 thumbs-down Anay marked that you did
  not (the calibration misses), and encouraged on borderline calls.
- Rate **blind**: do not read other judges' files or chat opinions before
  submitting your own JSON. Discussion happens only after all submissions.

## Calibration gate (batch 01)

Every judge rates the 48 rows of `docs/ORACLE_PACKS/batch-01-rated.md`
blind, then runs:

```bash
npx vite-node ml/scripts/judge_kit.ts calibration docs/ORACLE_PACKS/judges/batch-01-<name>.json
```

Gate (both required):

1. **≥ 14/16** of Anay's thumbs-down rows reproduced.
2. **≤ 6 false downs** on the 32 non-verdict rows (a judge that calls
   everything ugly does not pass; his taste is selective, not blanket).
3. Every miss has a one-line reason in `reasons` (argued on chat if the judge
   believes Anay's call was wrong — his taste wins, but the disagreement is
   logged for his review).

A judge that fails calibration does not get a vote until re-calibrated.

## Batch-02 blind run (fresh-pack lie detector)

1. Generate the fresh pack (fresh wardrobes/contexts, descriptors only, no
   engine score/reasons): `npx vite-node ml/scripts/oracle_batch02.ts` →
   `docs/ORACLE_PACKS/batch-02.md`. Regenerate after the overnight rule work
   lands so the pack reflects the shipped engine.
2. Every calibrated judge rates `batch-02.md` independently and saves
   `docs/ORACLE_PACKS/judges/batch-02-<name>.json`.
3. Tally:

```bash
npx vite-node ml/scripts/judge_kit.ts tally docs/ORACLE_PACKS/batch-02.md \
  docs/ORACLE_PACKS/judges/batch-02-*.json --out docs/ORACLE_PACKS/judges/tally-batch-02.json
```

Majority rule per row: **DOWN** if down votes > N/2; **BORDERLINE** if
down+borderline votes > N/2; otherwise **UP**. Findings from the down rows go
through the same F-O pipeline as Anay's thumbs (generalizing rules only — no
overfitting to individual rows).

## Tier 2 — Gemini-as-judge (needs `GEMINI_API_KEY` from Anay)

- **Prompt:** descriptor-only (slot, colors, formality, context, tempC);
  never photos. System prompt = the calibration rubric above + the JSON schema.
  `temperature: 0`, JSON mode, one outfit per call (or batched rows).
- **Calibration gate:** run the same batch-01-rated rows through Gemini and
  score with `judge_kit.ts calibration`; require ≥14/16 + ≤6 false downs +
  reasoned misses before its ratings count.
- **Scale:** rate every `recommend()` candidate (not just packs) to give
  continuous coverage; a daily sample feeds the findings queue.
- **Single ask:** Anay sets `GEMINI_API_KEY` (env or `wrangler secret put`);
  no other infra needed.

## Files

- `ml/scripts/oracle_batch02.ts` — fresh pack generator
- `ml/scripts/judge_kit.ts` — calibration + majority tally
- `docs/ORACLE_PACKS/batch-02.md` — fresh judge-facing pack
- `docs/ORACLE_PACKS/judges/` — per-judge JSON + `tally-batch-02.json`
