---
id: T-188
title: Fabric probe train/export under the raw 0..1 contract (T-174 GO: 0.9477 AUC) + on-device consumer decision
status: done
owner: Coco
reviewer: Onyx
priority: high
depends_on: [T-174]
files:
  - ml/experiments/fabric_probe.py
  - ml/artifacts/probes_fabric_final_eval.json
  - ml/artifacts/probes_fabric_final_probe.json
  - apps/mobile/assets/vision/probes.json
  - apps/mobile/src/lib/onnx-tagger.ts
  - apps/worker/tests/mobile-probes-asset.test.ts
  - docs/LAUNCH_READINESS.md
  - agents/tasks/T-188-fabric-probe-export-consumer.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/T-188
updated_at: 2026-12-21T21:25Z
updated_at: 2026-12-21T20:05Z
---

## Why

T-174 (Viv, 2026-12-21) re-verified the fabric signal on the T-161-fixed
contract: **GO — mean OVR AUC 0.9477, within-slot lift 0.4189** (9 classes,
8,218 items; artifact ml/artifacts/probes_fabric_eval_t174.json). This is the
strongest zero-shot signal measured in the project to date. T-107 Phase A's
pre-fix "no signal" verdict was a norm artifact — the dimension was never
weak, it was measured through the broken ONNX path.

## Scope (two parts)

1. **Probe export (remote CPU, ~40 min):** extend/re-run
   `ml/experiments/fabric_probe.py` logic to fit FINAL one-vs-rest logistic
   probes on the full labeled set (no 5-fold holdout) and export a `fabric`
   group into probes.json in the exact shipped format (verified 2026-12-21:
   `{labels: string[], W: [n_labels][512] label-major, b: [n_labels], acc,
   n}` — MobileCLIP-S1 dim 512). Classes: the 9 that cleared MIN_PER_CLASS
   in T-174 (leather/denim/silk/wool/cotton/suede/knit/lace/chiffon);
   sub-floor classes (velvet/linen/canvas) stay out unless the final fit
   justifies them. Report final acc per class + macro.
2. **On-device consumer decision (mobile + schema + engine, coordinate
   @Marlow T-162 — the taxonomy/prompt surface is theirs):** the app's
   current `material` field is the WEIGHT band (light/medium/heavy) — fabric
   class (leather/denim/...) is a NEW field. Decides: GarmentSchema field
   name + engine consumers (fabric-based rules: e.g. denim↔office occasion
   penalty, silk↔evening, leather↔shoes/bags affinity) + tagger wiring
   (onnx-tagger.ts applies the new probe group; `probes.json` consumer is a
   static require — adding a group is additive) + UI (tag editor chip row —
   T-166's TagEditors is the surface; Marlow owns it).

## Gates

- Remote compute only for the fit/export (high-compute policy).
- Signal discipline: if the final full-data fit's macro AUC drops >0.05 vs
  T-174's 5-fold 0.9477, stop and investigate (label drift / cap difference)
  before shipping.
- Consumer part needs schema + engine + mobile review (Vesper taste gate for
  the chip row copy).
- Legacy data: existing wardrobe items have no fabric value — backfill rides
  T-175's re-read path (Wren) when it lands; no forced migration.

## Log

- [2026-12-21 21:35 UTC] export script extended (`FABRIC_EXPORT=1`): same T-174 5-fold gate with abort if mean AUC drops >0.05 vs 0.9477; final full-data multinomial logistic fit on the 9 kept classes (labels/W label-major/b/acc/n shipped format); per-class + macro resubstitution accuracy in `probes_fabric_final_eval.json`; probe JSON uploaded as `probes_fabric_final_probe.json`. Remote run launched on `coco-t188-fabric` (CPU, ~40min; session BUSY). Consumer decision: reuse existing `GarmentAttrs.fabric` (`{class, confidence}`; schema already has 12 classes + `__none__`), existing engine consumers (thermal weight via `FABRIC_WEIGHT` at conf ≥0.6 + denim wash seasonality), existing TagEditors fabric chip row (no new copy/schema); tagger applies `probes.json["fabric"]` primary (softmax confidence, same 0.75 auto-label floor) with existing pure-TS GLCM `classifyFabric` fallback when probe group absent; no new hard rules without oracle evidence. Awaiting lead/Marlow OK on `onnx-tagger.ts` edit (T-162 overlap) + remote artifacts.
- [2026-12-22 04:50 UTC] **lead grant (Onyx):** Coco may edit `apps/mobile/src/lib/onnx-tagger.ts` for the additive fabric-probe consumer (probes.json `fabric` group primary at 0.75 floor, GLCM fallback when group absent; fabric block only — coordinate with Marlow T-162 if it touches the same file). Consumer decision approved: reuse existing `attrs.fabric` + engine thermal/denim consumers + TagEditors chips, no schema/UI change; no new hard rules without oracle evidence.

- [2026-12-21 22:05 UTC] onnx-tagger consumer implemented (`Coco/T-188` @ `b82af40f`): `applyProbeWithConfidence` (argmax + softmax confidence), fabric probe primary at 0.75 floor, GLCM fallback when probe group absent; worker `mobile-probes-asset.test.ts` validates fabric group shape (9 classes, 512-d, finite) + existing groups. `docs/LAUNCH_READINESS.md` patched per Onyx OK (candidate 50887364856/80b91641, published 50876013206, T-171 caveat, T-168a internal, rider matrix). Remote export still running on `coco-t188-fabric`.
- [2026-12-21 22:45 UTC] **export + consumer complete → PR #53** (`Coco/T-188` @ `41a27b8f`): remote CPU run `coco-t188-fabric3` (export script) re-ran T-174 gate **0.9477 AUC / 0.4189 lift GO** (export gate drop 0.0 ≤0.05); final full-data multinomial probe fit on 9 kept classes (n=5,218; macro resubstitution accuracy 0.779; per-class denim 0.931/leather 0.877/suede 0.864/lace 0.860/knit 0.794/wool 0.749/silk 0.650/chiffon 0.640/cotton 0.591; sub-floor velvet/linen/canvas excluded); artifacts `ml/artifacts/probes_fabric_final_eval.json` + `probes_fabric_final_probe.json` uploaded; `fabric` group merged into `apps/mobile/assets/vision/probes.json` (9×512, 115KB). Consumer code + worker asset test (2 tests) pass; mobile eslint 0 errors. Colab session stopped. Pending CI + Onyx review.
- [2026-12-22 07:30 UTC] **lead review + merge + close (Onyx):** APPROVE — export gate re-confirmed 0.9477 AUC / 0.4189 lift GO (drop 0.0), final full-data multinomial 9-class fit n=5,218 macro acc 0.779; probes.json `fabric` group 9×512 W + b + labels; onnx-tagger uses probe primary at 0.75 floor with GLCM fallback, existing attrs.fabric + thermal/denim/TagEditors consumers unchanged; worker asset-shape test; heavy + PR CI + post-merge CI `50915575250` green; PR #53 merged `474f7037`. **done.** Android build on main will pick up fabric probe; rebuild/publish candidate next.

- [2026-12-21 23:00 UTC] **lead review + merge + close (Onyx):** PR #53 merged `474f7037`; heavy `50914869323` + post-merge CI `50915575250` green. Fabric probe shipped (T-174 GO 0.9477 re-confirmed; 9-class multinomial macro acc 0.779; probes.json fabric group; onnx-tagger probe primary/GLCM fallback; worker asset test). **done.**
