---
id: T-088
title: Cutout quality — evaluate fashion-specific segmenter vs u2netp (T-087 option 2)
status: in-progress
owner: Yves
reviewer: Onyx
priority: medium
depends_on: [T-087]
files:
  - ml/
  - apps/mobile/src/lib/segment.ts
  - agents/WORKFORCE.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/tasks/T-088-segmenter-eval.md
branch: Yves/T-088
updated_at: 2026-12-18T20:45Z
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
