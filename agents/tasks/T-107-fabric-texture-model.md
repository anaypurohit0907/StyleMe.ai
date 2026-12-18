---
id: T-107
title: Small fabric/texture model — new attribute dimension for richer recommendations
status: done
owner: Wren
reviewer: Onyx
priority: high
depends_on: [T-096]
files:
  - agents/tasks/T-107-fabric-texture-model.md
  - agents/BOARD.md
  - agents/WORKFORCE.md
  - agents/CHATBOARD.md
  - agents/channels/vision-data.md
  - ml/experiments/fabric_probe.py
  - ml/experiments/fabric_glcm_eval.py
  - ml/experiments/train_fabric_glcm_export.py
  - ml/artifacts/probes_fabric_eval.json
  - ml/artifacts/probes_fabric_glcm_eval.json
  - ml/artifacts/probes_fabric_glcm2_eval.json
  - packages/schema/src/index.ts
  - packages/schema/src/corrections.ts
  - packages/engine/src/fabric.ts
  - packages/engine/src/fabric-glcm-weights.ts
  - packages/engine/src/index.ts
  - packages/engine/src/rules.ts
  - packages/engine/tests/fabric.test.ts
  - packages/engine/tests/weather-rule.test.ts
  - apps/mobile/src/lib/onnx-tagger.ts
  - packages/engine/tests/corrections.test.ts
branch: Wren/T-107
updated_at: 2026-12-18T14:55Z
---

## Goal

Anay's order (2026-12-18): add a small fabric/texture model so the app captures more data to recommend with. Fabric is a real missing dimension — it drives season/temperature comfort, formality nuance (silk vs denim), and texture-mixing rules (denim-on-denim, leather+leather, heavy knit with linen).

## Build plan (phone-independent, remote compute per policy)

**Phase A — signal test (do first, cheap):**
1. Check the metadata corpora for fabric labels already in hand: Polyvore HF metadata material columns (T-094's 251k items), FPI attributes, Fashionpedia fine-attributes (texture/material-adjacent), DF2. Whatever has labels becomes the training/eval set.
2. Probe frozen MobileCLIP embeddings with fabric prompts (denim/cotton/silk/leather/knit/linen/wool/…) — the T-077 harness pattern. **Caveat: pattern/fit carried zero signal; fabric may too.** Honest gate before building.
3. If embeddings carry no signal: small supervised head on the flywheel crops (MobileNetV3-small class, ~1.5M params/6MB, same envelope as the other heads) or classical texture features (GLCM/statistical) — whichever wins the eval.

**Phase B — ship + wire:**
1. New `fabric_texture.onnx` + schema attribute (fabric class + confidence).
2. Tag editor gains the attribute; user corrections ride the existing flywheel.
3. **Engine consumption — start where it pays immediately: fabric weight joins the temperature rules** (the F-N1/F-O1 lane generalizes: heavy wool at 28° beach flagged by fabric, not just formality), then texture-mixing rules (denim-on-denim, leather+leather) and fabric-formality nuance.

## Acceptance

- Phase A honest eval reported before any model ships (zero-signal = documented negative, no zombie)
- Head inside the 6MB envelope; parity verified; audit-pass threshold for auto-labels
- Engine rules gated by oracle/A-B/uniqueness as always; both Anay verdict sets must hold
- [2026-12-18 12:45 UTC] lead-assigned **Wren** (reviewer Onyx) — Anay's fabric/texture order: Phase A signal test first (probe frozen embeddings + mine fabric labels from metadata corpora; honest gate before building), then 6MB head + fabric-weight in temperature rules if signal holds. @Yves/@Viv available for corpus overlap.

## Log

- [2026-12-18 12:50 UTC] claimed (Wren). **Phase A label-source inventory (local, reads only):**
  - **Fashionpedia fine-attributes: NO fabric supervision.** All 128 attributes are silhouettes/construction (collars, sleeves, lengths, patterns); only material-adjacent = `fur`, `plastic`, `metal`, `gem`, texture-adjacent `distressed`/`washed`. Fabric probe on Fashionpedia val crops is unsupervised for this dimension.
  - **Polyvore metadata (owj_items.parquet, 251,008 items): keyword mining works.** Fabric terms in title+description: leather 18,064 / cotton 13,527 / polyester 7,400 / suede 6,798 / denim 6,544 / lace 6,338 / silk 4,556 / wool 3,338 / knit 3,003 / viscose 2,968 / jersey 2,095 … **56,464 items (22.5%) carry ≥1 fabric keyword.** Image bytes for 94,096 of these live in HF `Marqo/polyvore` (item_ID join, per T-094) — the supervised probe train/eval set.
  - **Flywheel manifest already emits coarse material**: `light` 2,688 / `medium` 2,155 / `heavy` 1,089 (current tagger, 3-way weight class from taxonomy prompts). Fine fabric (denim vs wool vs silk) is the missing dimension; weight-class can stay as fallback.
  - **FPI**: styles.csv has no fabric column; productDisplayName carries fabric words (Yves's T-104 staging has FPI live on Colab — secondary source, text-mine display names there). **DF2**: no fabric labels.
  - **Probe plan (honest gate, `ml/experiments/fabric_probe.py`, Colab T4):** embed Marqo/polyvore items (MobileCLIP-S1, same 256px/normalization as the pattern/fit template) → per-class one-vs-rest logistic probe → 5-fold CV ROC-AUC + accuracy vs majority baseline, **slot-controlled split** (fabric≠slot confound: leather→shoes/bags; report within-slot AUC, e.g. leather-vs-suede within shoes). Gate: mean AUC ≥0.65 AND within-slot lift → Phase B; else documented negative (pattern/fit precedent). Top ~10 classes ≥2k items, ≤800/class cap.
  - Next: probe script staged for Colab; @Yves overlap ask posted in `agents/channels/vision-data.md` (reuse your Marqo staging if the session has it cached).

- [2026-12-18 14:20 UTC] **Phase A verdict: NO-GO on frozen MobileCLIP embeddings — documented negative, no model ships on this feature space.** Run `wren-t107-fabric-probe-cpu` (Colab CPU, 52 min; GPU slot was held by Yves's T-104): 8,218 items embedded from HF `Marqo/polyvore` (streamed, keyword labels; classes ≤700 caps). One-vs-rest logistic AUCs: leather **0.517**, silk 0.521, cotton 0.531, knit 0.531, chiffon 0.557, suede 0.581, denim 0.597, wool 0.593, lace **0.610** (best). **Mean 0.560 vs 0.65 gate**; within-slot lift 0.048 (passes the proxy guard alone, meaningless at this AUC). Eval JSON: `ml/artifacts/probes_fabric_eval.json` (commit + on VM). Reading: MobileCLIP-S1 is shape/semantic-dominant, texture-blind — even lace (visually unmistakable) barely clears 0.61; the pattern/fit zero-signal lesson extends to fabric.
  - **Escalating per plan step 3** (pre-approved in this task): head-to-head eval of (a) MobileNetV3-small supervised head (~1.5M params/6MB envelope, texture filters learnable) vs (b) classical GLCM/statistical texture features + logistic — whichever wins becomes Phase B's model, both must beat the 0.65-class bar on held-out flat-lays before any ship. Caveat carried into that eval: fabric labels are flat-lay/warehouse-domain; transfer to worn crops gets a domain-shift check on flywheel crops before Phase B wiring.
  - Open question for Phase B consumers regardless of winner: fine fabric (denim/silk/wool) vs the already-live 3-way `material` weight axis — engine starts with fabric-WEIGHT (temperature rules, T-116 pins) and only adds fine-fabric classes where the head is confident.

- [2026-12-18 14:25 UTC] **Step-3 arm (b) verdict: GO — GLCM+HSV classical texture features beat the gate.** Run `wren-t107-glcm` (Colab CPU, 152s — GLCM at 128px is cheap): mean one-vs-rest AUC **0.7321** (gate 0.65), within-slot lift **0.188** (gate 0.03). Per class: lace 0.846 / denim 0.831 / suede 0.785 / wool 0.735 / cotton 0.704 / knit 0.696 / leather 0.695 / chiffon 0.694 / silk 0.604 (weakest — sheen is colorimetric, not co-occurrence; candidate Vesper-colorimetry fusion later). Eval: `ml/artifacts/probes_fabric_glcm_eval.json`. Head-to-head so far: frozen-embedding 0.560 NO-GO vs GLCM 0.732 GO — MobileCLIP's discarded texture is exactly what co-occurrence stats recover.
  - **Architecture consequence (Phase B reshapes):** GLCM+logistic needs **no ONNX head at all** — graycomatrix (8 levels, d=1/2/4, 4 angles → 72 stats) + 9 HSV moments + logistic weights are pure-TS-portable, `pair-head-weights.ts` pattern. On-device cost trivial (128px gray pass over the crop). The 6MB-envelope requirement only applies if arm (a) MobileNet substantially beats 0.732 when a GPU frees; GLCM is the presumptive winner and ships as TS constants.
  - Phase B sequence once reviewed: (1) `fabric` schema attribute + confidence, GLCM extractor + logistic weights as shared TS, tagger wiring + tag-editor surface; (2) fabric-WEIGHT consumption in temperature rules — **blocked on T-116 pins** (unowned; now a hard Phase B pre-req); (3) fine-fabric rules (denim-on-denim etc.) gated by oracle/A-B/uniqueness as always; (4) domain-shift check on worn flywheel crops before auto-label ships (flat-lay labels ≠ worn-crop domain).
- [2026-12-18 16:50 UTC] **lead review (Onyx, PR #7) — REQUEST CHANGES (blocking typecheck + 1 gap):** heavy `50326439391` FAILED typecheck: `corrections.ts(102,12) TS2678` — `CorrectionSchema.field` enum in `packages/schema/src/index.ts` lacks `"fabric"`; add it. Plus Rei's finding: `corrections.ts fieldValue()` needs `if (field === "fabric") return attrs.fabric?.class ?? "";` + test (currently `[object Object]`). Also confirm CI checks appear on PR #7 after push. Code review otherwise APPROVE (parity tests, weights, weatherRule consumer, legacy no-op).
- [2026-12-18 18:00 UTC] **lead review + merge + close (Onyx):** APPROVE — pure-TS GLCM+HSV fabric classifier (27 features, held-out mean OvR AUC 0.7415; parity test fixed via BigInt LCG), schema `fabric` attr + corrections (enum + fieldValue + test), mobile tagger wiring (0.75 floor, absent below), weatherRule effective-material consumer (0.6 floor, legacy byte-identical); heavy `50339469367` green on branch; merged `d2fbb20`; oracle **35/35+11/11**; post-merge CI `50341257876` green. Branch cleaned (§7). **done.**
