---
id: T-171
title: Pattern/fit zero-shot groups produce no signal (100% default on 16,275 crops) — diagnose prompt geometry
status: backlog
owner: —
reviewer: Onyx
priority: medium
depends_on: []
files:
  - agents/tasks/T-171-pattern-fit-zeroshot-dead.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
updated_at: 2026-12-21T16:42Z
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
