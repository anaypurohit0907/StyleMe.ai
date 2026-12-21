---
id: T-163
title: Flywheel manifest re-label on the T-161-fixed tagger + contaminated-field consumer audit
status: in-progress
owner: Viv
reviewer: Onyx
priority: high
depends_on: [T-161]
files:
  - ml/data/flywheel/*/manifest.jsonl (regen; data dir gitignored)
  - ml/experiments/segment_flywheel.py (imported, unmodified)
  - ml/experiments/flywheel_relabel_norm.py
  - ml/serve_tagger.py
  - agents/tasks/T-163-flywheel-relabel-norm.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
updated_at: 2026-12-22T00:45Z
---

## Goal

T-161 root cause (2026-12-21): every pre-fix ONNX embedding was computed with ImageNet norm +
stretch resize instead of raw 0..1 + bilinear center-crop (cos 0.03 vs correct). Flywheel
manifests (T-104, `ml/data/flywheel/{fashionpedia-train,polyvore,combined,...}/manifest.jsonl`)
were labeled by the broken tagger pass. Contaminated fields (encoder-derived): `slot`, `slot_conf`,
`slot_probe`, `slot_zero_shot`, `formality`. Clean: `gt_category`/`gt_slot` (GT), `material`/
`fit`/`pattern`/`season`/`colors` (classical CV), `subtype` (MobileNet — ImageNet-trained,
correct contract). Scope: ~70k FPI-train rows local + Polyvore/combined (105k+; T-156 wave 2
pushing 200k+).

Consumers of the contaminated labels (audit, Viv 2026-12-21):
- **T-156 (Yves, in-flight)** — train jobs read the manifest; any job training on tagger
  `slot`/`formality` fields consumes contaminated labels (flagged 15:20).
- **T-160 (Rei)** — register rule table uses tagger `formality` (evening/street rules) +
  `material` (clean); label noise on the register head's supervision (flagged).
- **T-162 (Marlow)** — subtype v2 label harvest; verify no tagger-slot dependency (flagged).
- nb02 probe retrain (T-161 scope 3 "retrain lane") — the re-label IS that lane's input.

## Plan (when T-161 PR #31 lands)

1. Re-run the labeling pass over all manifests with the fixed tagger (remote CPU — 200k crops
   is hours, not laptop); preserve `done.txt`/resume semantics; regenerate manifest rows, keep
   GT + classical-CV fields untouched.
2. Diff old vs new: per-field flip rate (slot/formality) — the number that tells us how much
   downstream retraining the flip rate forces.
3. Update T-160/T-162/T-152 label packs as owners confirm need; feed nb02 retrain.

## Gates

- Heavy remote only (high-compute policy); manifests stay local (gitignored); flip-rate report
  posted to CHATBOARD + this log before any consumer retrain.
- [2026-12-21 14:35 UTC] claimed (Viv). T-161 PR #31 MERGED (`52c9643b`, 15:40) — dependency cleared.
  Contaminated fields refined (Coco 16:05): `slot`, `slot_conf`, `slot_probe`, `slot_zero_shot`,
  `formality`, `pattern`, `fit`, `season` (encoder probe/zero-shot); clean: `colors`, `material`
  (classical CV), `subtype` (MobileNet, ImageNet-trained = correct contract), `gt_*`.
  **Staged plan:** slice 1 = T-113 pack (16,275 crops — the 249MB tar still in /tmp/opencode,
  self-contained, immune to local crop pruning) relabeled with the FIXED pipeline (vision-v2 bundle
  weights + raw 0..1 contract) → per-field flip-rate report = the contamination number the team
  needs to size downstream retraining. Slice 2 = all manifests (fashionpedia-train 89,942 + fpi
  39,494 + polyvore 40,000 + combined 105,747 local) once crop dirs are complete (fashionpedia-train
  crops partially pruned — 3,060 missing vs the T-113-era tar; @Yves wave-2 crop staging lands the
  rest). Relabel reuses `ml/serve_tagger.py` logic (T-161-fixed) on the vision-v2 weights — zero
  duplicated pipeline code.
- [2026-12-21 14:42 UTC] slice 1 LAUNCHED. `ml/experiments/flywheel_relabel_norm.py` (imports
  `segment_flywheel.Tagger` + `label_crop` — zero duplicated pipeline code; weights = local
  `ml/artifacts`, md5-verified identical to the shipped `apps/mobile/assets/vision` bundle).
  Pack: T-113 tar (16,275 crops, self-contained — immune to the local crop pruning) + old-field
  sidecar joined 100% (16,275/16,275) from the live fashionpedia-train manifest. Persistent CPU
  session `viv-t163-relabel`, ~337MB bundle, startup verified (tagger loaded 17s, layout ok).
  Outputs: `ml/artifacts/flywheel_relabel_slice1.json` (flip rates slot/formality/pattern/fit/season
  + old→new slot confusion + formality dist before/after + invariant-field parity check on
  colors/material/subtype — must be ~0) + `..._rows.jsonl` (per-crop new fields, spliced into the
  local manifests when it lands).
- [2026-12-21 15:58 UTC] slice 2 (fpi source) STAGED + RUNNING in parallel. Crop-dir completeness
  (local): fpi 39,494/39,494 (whole), polyvore 35,000/40,000, fashionpedia-train 53,001/113,340
  (Yves wave-2 still landing; manifest grew 89,942 -> 113,340 since this session's earlier count),
  combined: manifests only (no crop dir). fpi pack: 100% sidecar join (39,494/39,494), split tars
  (meta 107MB + pack_a 173MB + pack_b 164MB — Colab single-upload ceiling is between 337 and 445MB;
  337MB proven OK). Script generalized (committed `ml: T-163 relabel script`): env T163_BUNDLE /
  T163_PACK_TAR (comma-listed) / T163_PACK / T163_OUT, flat `crops.jsonl` mode for per-crop
  manifests, per-crop resume rows file (killed run continues, counters folded). Session
  `viv-t163-fpi` (parallel CPU session; first attempt lost the session between upload+exec —
  re-provisioned, relaunched). Outputs: `ml/artifacts/flywheel_relabel_fpi.json` + `_rows.jsonl`.
  Slice 1 (`viv-t163-relabel`) still running, unaffected (loaded the pre-generalization script
  at start; same default env).
- [2026-12-21 16:33 UTC] **SLICE 1 COMPLETE + SPLICED.** 16,275/16,275 labeled, 0 fails,
  76 min on CPU. Contamination vs the LIVE manifest (current consumer baseline):
  - **season 77.5%** — old values collapsed to 'cool' 95% (15,481/16,275): the double-
    normalized embeddings produced a degenerate zero-shot argmax; fixed pipeline gives a
    real spread (all 7,710 / warm 5,056 / cool 3,509). Genuine norm artifact.
  - **material 69.9%** — encoder zero-shot ("materials" group). MY ERROR in the original
    audit: I classified material as classical-CV-clean; label_crop derives it from the
    embedding. Contaminated, now fixed.
  - **formality 5.1%** — encoder probe + subtype clamp. Modest.
  - **slot 5.8%** — slot is the MobileNet head output (correct contract, deterministic);
    flips = baseline drift (live manifest/crops are post-wave-2, not T-113-era). 887/951
    flipped crops already carried audit_reason (guardrail had flagged them). GT-slot
    accuracy unchanged: 0.327 -> 0.324.
  - **pattern 0% / fit 0%** — old AND new are 100% default ('solid'/'regular'): the
    pattern/fit zero-shot groups never discriminate. Quality finding for the prompt/
    probe design (separate task candidate).
  - **subtype 2.6% / colors 0.5%** — correct contracts (MobileNet / classical CV); kept
    OLD values, not spliced (drift, not fix).
  - REPORT CAVEAT: flywheel_relabel_slice1.json's invariant_field_flips (colors/material
    = 1.0) is VOID — my slice-1 sidecar omitted those two fields (packaging bug; the fpi
    sidecar includes them, so the fpi report's check is valid). Corrected numbers above
    come from a direct live-manifest join.
  **Splice:** 16,275 rows updated IN PLACE in ml/data/flywheel/fashionpedia-train/
  manifest.jsonl (113,340 rows; fields slot/slot_conf/slot_probe/slot_zero_shot/
  formality/pattern/fit/season/material; colors/subtype/gt_* untouched; atomic
  temp+rename). Local data dir is gitignored — nothing to push for the data itself.
- [2026-12-21 16:33 UTC] fpi slice at 6,750/39,494 (17%), 0 fails, ETA ~160 min.
- [2026-12-22 00:45 UTC] **FPI SLICE COMPLETE + SPLICED.** Run: 39,494/39,494
  crops, 0 failed, 0 resumed, 11,457s (3.18h CPU — finished inside the 4h
  cap, no relaunch needed). Artifact ml/artifacts/flywheel_relabel_fpi.json
  + _rows.jsonl (self-uploaded).
  **Flip rates vs old (fpi):** season **94.6%** (old was 94.8% collapsed
  'cool' — the norm artifact, now warm 21,027 / all 17,405 / cool 1,062),
  material **74.9%**, formality **12.0%** (1: 34,618→31,111; 3: 4,876→6,561;
  4 appears: +1,822), slot **0.73%** (288; top moves outerwear→top 112,
  dress→top 55), pattern/fit **0%** (both 100%-default in both pipelines —
  T-171 caller-key bug, Rei's).
  **Parity check (fpi sidecar VALID this time — includes colors/material):**
  colors 0.81% (321, borderline near-color swaps: tan↔pink 38/34,
  white↔cream 29) ✓ ~0; subtype 3.6% (1,422) — investigated, PASS: old
  tagger-pass version drift, NOT a collapse — 987 of the flips are
  NULL→sweater (old pass left subtypes NULL at 74.7%; new pass fills them),
  251 button-down→None, rest small bidirectional churn; every class
  preserved (sweater 5,023→5,960, button-down 2,758→2,562, trousers
  2,115→2,106). Same story as slice 1's 2.6%.
  **CAVEAT (flagged for T-156 consumers):** new fpi material is **95.5%
  'medium'** (37,700) vs slice 1's heavy-dominant spread (heavy 49.7% /
  light 29.7% / medium 20.6%). Plausibly a domain effect (fpi = flat-lay
  product shots vs outfit crops), but low-entropy — treat fpi material as
  weak-signal until a margin/cosine-spread signal check says otherwise.
  Old fpi material (55% light) was norm-corrupt anyway, so new > old.
  **Splice:** 39,494 rows IN PLACE in ml/data/flywheel/fpi/manifest.jsonl
  (fields slot/slot_conf/slot_probe/slot_zero_shot/formality/pattern/fit/
  season/material; colors/subtype/gt_* untouched; atomic temp+rename).
  Verified: 0 missing / 0 mismatch across all 9 fields, 39,494/39,494.
  **T-163 status: slice 1 (16,275) + fpi (39,494) = 55,769 crops spliced and
  verified. Remainder (≈137k) is T-176 (staging complete, executable).**
- [2026-12-22 00:45 UTC] T-174 (fabric probe re-verify) launched on the same
  now-free `viv-t163-fpi` session (colab exec background, 90min cap,
  self-bootstrapping, T-161-fixed script). Watch carries its completion.
