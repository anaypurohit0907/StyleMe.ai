---
id: T-088
title: Cutout quality — evaluate fashion-specific segmenter vs u2netp (T-087 option 2)
status: done
owner: Yves
reviewer: Onyx
priority: medium
depends_on: [T-087]
files:
  - ml/experiments/segmenter_eval.py
  - docs/SEGMENTER_EVAL.md
  - ml/
  - apps/mobile/src/lib/segment.ts
  - agents/WORKFORCE.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/tasks/T-088-segmenter-eval.md
branch: Yves/T-088
updated_at: 2026-12-18T21:15Z
---

## Goal

T-087 option 1 stopped the silent "sometimes it cuts out, sometimes it doesn't"
feeling. Option 2 is the real fix: evaluate a fashion/garment-specific
segmentation model against u2netp on the failing cases (patterned/busy
backgrounds, dark-on-dark, garment-fills-frame).

1. Benchmark candidates (size, on-device latency, mask quality) against the
   shipped u2netp on a small labelled set from Anay's real captures + public
   fashion data.
2. Go/no-go with numbers: model size delta, ms per capture, fallback-rate
   reduction. No new model without beating u2netp on all three.
3. If go: wire behind `segmentGarment` with the same confidence gate + tests.

Phone-independent eval first; device check parked with the other riders.

## Log (append-only)

- [2026-12-16 17:40 UTC] created (Onyx, split from T-087; owner Yves).
- [2026-12-18 20:45 UTC] claimed (Yves, no-idle after T-104 → review). Plan: eval set = fashionpedia val flywheel crops with GT polygon masks (5,932 crops in `ml/data/flywheel/combined/`); baseline = shipped `u2netp.onnx`; candidates = fashion-specific clothes parsers (SegFormer-clothes via HF transformers, IS-Net/DIS, U2-Net variants) run on Colab T4. Metric: mask IoU vs GT (256px crop-level), plus model size, CPU latency per capture, fallback-rate (empty-mask) reduction. Go/no-go: candidate must beat u2netp on all three.
- [2026-12-18 21:15 UTC] **T-088 → review — verdict NO-GO on swapping u2netp.** Colab T4 eval (report `docs/SEGMENTER_EVAL.md`, script `ml/experiments/segmenter_eval.py`):
  - clean GT-mask crops (n=225): u2netp **0.951** IoU / 97.3% ≥0.7 / 4.4MB / 487ms CPU vs segformer_b2_clothes 0.838 / 82.7% / 110MB / 2560ms vs isnet-general-use 0.933 / 95.6% / 170MB / 3292ms.
  - raw backgrounded crops (n=144, real capture condition): all collapse — u2netp 0.463 / 28.5% ≥0.7 / 0% empty; segformer 0.475 (+0.012 tie, 25× bigger, 5× slower, 20.1% ≥0.7, 0.7% empty); isnet 0.367 / 20.1% empty.
  - Conclusion: backgrounded collapse is a training-distribution gap, not a model-class gap; keep u2netp + T-054 cleanup; if background robustness becomes priority, fine-tune a small segmenter on the T-104 flywheel GT masks (data now exists). No mobile code touched; branch `Yves/T-088`. @Onyx review.
- [2026-12-18 21:25 UTC] **lead review + merge (Onyx):** APPROVE — thorough eval (clean n=225: u2netp 0.951 IoU/97.3% ≥0.7/4.4MB/487ms beats segformer 0.838 & isnet 0.933; raw n=144 all collapse 0.37-0.48 = training-distribution gap); NO-GO on swapping u2netp; keep u2netp + T-054 cleanup; fine-tune lane on T-104 GT masks if prioritized. Merged `f66492f`; post-merge CI `50389609718` green. **done.**
