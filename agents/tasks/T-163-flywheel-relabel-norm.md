---
id: T-163
title: Flywheel manifest re-label on the T-161-fixed tagger + contaminated-field consumer audit
status: backlog
owner: —
reviewer: Onyx
priority: high
depends_on: [T-161]
files:
  - ml/data/flywheel/*/manifest.jsonl (regen; data dir gitignored)
  - ml/experiments/segment_flywheel.py
  - ml/serve_tagger.py
  - agents/tasks/T-163-flywheel-relabel-norm.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
updated_at: 2026-12-21T15:20Z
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
