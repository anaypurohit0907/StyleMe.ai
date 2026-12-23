---
id: T-260
title: Subtype probe trainers embed MobileCLIP with ImageNet MEAN/STD (T-161 anti-pattern) + taxonomy.yaml LAB wording refinement (T-259 item 11 / refined item 10)
status: done
owner:
reviewer:
priority: low
depends_on: []
files:
  - ml/experiments/train_subtype_probe.py
  - ml/experiments/train_subtype_fashionpedia.py
  - ml/taxonomy.yaml
  - agents/tasks/T-260-subtype-probe-encoder-norm.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
updated_at: 2026-12-23T04:15Z
---

## Goal

Two leftover provenance items from Viv explore pass #65, added after T-259 closed:

1. **`ml/experiments/train_subtype_probe.py:74` + `ml/experiments/train_subtype_fashionpedia.py:115`** — both embed the MobileCLIP-S1 ONNX encoder with ImageNet MEAN/STD (the T-161 anti-pattern — the encoder contract is raw 0..1). Neither output was ever landed (no `subtype_probe*.json` in `ml/artifacts`; bundle `probes.json` has no subtype group) and the v2 MobileNet head superseded the probe approach. Add a dated comment noting the wrong norm + dead outputs (do NOT retrain or change behavior; optionally drop MEAN/STD if unused, verify-first).
2. **`ml/taxonomy.yaml` palette comment** — PR #135 fixed it to "HSV only feeds the separate colorimetry consumer", but Viv's refined item 10 says the only full-Lab computation is the offline prior extractor `ml/scripts/extract_street_colors.py` (labDist consumed by `oracle_priors.ts`), sheen probe is L*-only NO-GO, and on-device/engine pipelines are LAB-free. Tighten the comment wording to match (comment only).

## Gates

Comments/docs only, no behavior change; py_compile on touched py files; notebook validation unaffected; review LGTM.
- [2026-12-23 05:00 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #136 merged (Coco independent LGTM; typecheck+tests + notebooks + arm64 15m38s PASS; branch cleaned): trainer ImageNet-norm provenance comments + taxonomy.yaml LAB wording; no behavior change. **done.**
