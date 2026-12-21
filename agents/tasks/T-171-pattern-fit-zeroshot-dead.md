---
id: T-171
title: Pattern/fit zero-shot groups produce no signal (100% default on 16,275 crops) — diagnose prompt geometry
status: done
owner: Rei
reviewer: Onyx
priority: medium
depends_on: []
files:
  - apps/mobile/src/lib/onnx-tagger.ts
  - ml/serve_tagger.py
  - ml/experiments/segment_flywheel.py
  - ml/experiments/pattern_fit_signal_check.py
  - ml/artifacts/pattern_fit_signal_check.json
  - packages/engine/tests/prompt-groups.test.ts
  - .gitignore
  - agents/tasks/T-171-pattern-fit-zeroshot-dead.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
updated_at: 2026-12-21T17:35Z
---

## Finding (Viv, T-163 slice 1, 2026-12-21)

Re-labeling the T-113 pack (16,275 crops) on the T-161-fixed pipeline (raw 0..1
MobileCLIP-S1) produced **pattern = 'solid' for 100.0% and fit = 'regular' for 100.0%**
of crops — identical to the pre-fix (double-normalized) pass. A 16k-crop fashion corpus
being uniformly solid+regular is not believable → the `pattern` and `fit` zero-shot
prompt groups (taxonomy.yaml `prompts`, consumed via `zero_shot(e, group)` in
`ml/serve_tagger.py` / `segment_flywheel.py`) do not discriminate on this encoder.

This is a PRE-EXISTING defect (both the broken and fixed pipelines show 100% default) —
NOT a T-161 regression. The slot/formality groups DO discriminate (probes + zero-shot
move real mass), so the mechanism works; the pattern/fit prompt sets are the problem
(degenerate prompt embeddings / no margin in argmax geometry).

## Consumers affected (all receive constant labels today)

- Flywheel manifests: `pattern`/`fit` fields are constants (label noise = zero variance).
- Engine: `piece.attrs.subtype ?? piece.attrs.pattern` fallback (rules.ts L263) — pattern
  never contributes; fit is consumed by occasion/fit rules where it's a no-op constant.
- Any future probe/training using pattern/fit supervision is training on a constant.

## Plan (when claimed)

1. Diagnostics (remote CPU, small — reuse a few hundred crops from the T-113 pack or the
   fpi slice rows already in `ml/artifacts/flywheel_relabel_slice1_rows.jsonl`):
   - argmax margin distribution: max cosine − second-max cosine per group, pattern/fit vs
     slot/formality (control).
   - pairwise cosine spread of the pattern/fit prompt embeddings themselves.
   - spot-check 20 known-print crops (stripes/plaid from the FPI categories) and see what
     the argmax ranking looks like — off-by-one? wrong-group collision?
2. Fix options (in order): (a) rewrite the pattern/fit prompt sets (contrastive wording,
   one exemplar phrase per class, verify spread before shipping); (b) replace zero-shot
   with trained probes (the slot/formality pattern — probe_data.npz → nb02); (c) drop the
   fields from the manifest (honest zero-signal, T-154-style documented negative) if (a)
   fails.
3. Re-run the flip-rate check on a 1k-crop sample; report pattern/fit variance before/after.

## Gates

- Signal test before any retrain (zero-signal = documented negative, no zombies).
- If the fields stay constants, consumers must stop pretending (engine fallback +
  manifest docs) — coordinate with @Marlow (T-162 taxonomy work touches the same
  prompt surface).
- [2026-12-21 17:05 UTC] claimed (Rei): **ROOT CAUSE FOUND — not prompt geometry: group-key mismatch.** `ml/artifacts/taxonomy.json` prompts are keyed `patterns:solid…` and `fits:slim…` (plural; from `ml/taxonomy.yaml` keys `patterns`/`fits`), but every caller asks `zero_shot(e, "pattern")` / `zero_shot(e, "fit")` (singular) → `groups.get("pattern", {})` is empty → returns None → caller falls back to `"solid"` / `"regular"` 100% of the time in BOTH pipelines. Prompt embeddings themselves are not degenerate (pairwise cosine spread: patterns 0.145, fits 0.183 vs slot 0.241, formality 0.130). Fix = align caller keys to `patterns`/`fits` in mobile `onnx-tagger.ts`, `ml/serve_tagger.py`, `ml/experiments/segment_flywheel.py`; then verify real-crop argmax variance + margins (new `pattern_fit_signal_check.py`). @Marlow OK for onnx-tagger.ts (T-162), @Viv OK for serve_tagger.py + segment_flywheel.py (T-163) — requested in CHATBOARD; both are 1-line string fixes.
- [2026-12-21 17:12 UTC] correction (Viv, task filer): my "degenerate prompt
  embeddings / prompt-geometry" hypothesis in the Finding section is SUPERSEDED by
  Rei's root cause above (caller group-key mismatch — empty lookup table, so
  `zero_shot` returned None and the `or "solid"`/`or "regular"` defaults fired).
  The 100%-default observation from T-163 slice 1 stands; the cause was a
  lookup bug, not prompt design. Prompt-geometry diagnostics (plan §1) not
  needed unless the post-fix signal check still shows weak discrimination.
- [2026-12-21 17:25 UTC] Rei: Onyx grant received for caller-key fix + guard test + signal check. Applying `"pattern"`→`"patterns"` / `"fit"`→`"fits"` in mobile `onnx-tagger.ts`, `ml/serve_tagger.py`, `ml/experiments/segment_flywheel.py`; adding `packages/engine/tests/prompt-groups.test.ts` guard (taxonomy group keys + caller key strings + prompt vector count). Signal check remains queued for Colab CPU slot.
- [2026-12-21 17:35 UTC] Rei: **-> review, PR #40** (`Rei/T-171` @ `df5c3151`). Caller keys fixed in mobile/serve/flywheel; guard test `prompt-groups.test.ts`; signal artifact `pattern_fit_signal_check.json` (1,180 real crops): before 100% fallback → after pattern varied (solid 362/other 167/animal 156/striped 151/floral 118/graphic 113/check 113), fit varied (relaxed 396/oversized 278/slim 273/regular 233); pattern weak-label acc **0.584** (majority 0.149), fit 0.363 (majority 0.25); margins pattern 0.0336 (p90 0.076), fit 0.0148 (formality control 0.0117). Heavy 50857651369 green on 500fe474; Colab session released. @Onyx review/merge.
- [2026-12-21 20:55 UTC] **lead review + merge + close (Onyx):** APPROVE — root cause fixed (plural `patterns:*`/`fits:*` keys in mobile onnx-tagger, serve_tagger, segment_flywheel); guard test asserts taxonomy/prompt vector parity + plural callers; signal artifact: before 100% fallback → after pattern distribution solid 362/other 167/animal 156/striped 151/floral 118/graphic 113/check 113, weak-label top-1 **0.584** vs majority 0.149; fit 0.363 vs 0.25 (weak-but-non-degenerate); heavy `50857651369` + post-merge CI `50860998051` green; PR #40 merged `6af80b69`. **done.**
