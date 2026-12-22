---
id: T-214
title: Cutout model fails on non-white backgrounds — works on white, fails everywhere else
status: backlog
owner: Yves
priority: critical
depends_on: []
files:
  - apps/mobile/src/lib/segment.ts
  - ml/experiments/train_slot_worn_aug.py
branch:
updated_at:
---

## Goal

Anay's APK test: "the clipping model does well with white background and fails everywhere else."

This is the **known domain weakness** — u2netp is generic salient-object detection, not garment-specific segmentation. It handles clean white backgrounds (flat-lays on white surfaces) but degrades on:
- Patterned backgrounds (bedsheets, carpets, fabric)
- Low-contrast scenes (dark garment on dark surface)
- Busy/cluttered surfaces
- Similar-color garment-to-background

## Current state

- The background-augmented **slot classifier** (T-009) handles the downstream classification robustly — 88.2% on worn/street photos
- But the **cutout** (u2netp) still produces bad masks on non-white surfaces → the cutout confidence gate fires → falls back to full photo → user sees no background removal
- T-155's runtime cutout quality gate catches the worst cases (coverage/edge roughness) but the masks themselves are still bad

## Improvement paths (owner + lead pick)

### Path A: Retrain u2netp on flywheel masks (the cheapest big win)
- The flywheel has **206,633 crops with SAM2-quality masks** from the SAME image domains (Fashionpedia street, Polyvore items, FPI)
- Fine-tune a small salient-object model (same 1.1M params, same 320px input) on these masks
- The training data IS the deployment domain — this is exactly what fixed the slot classifier (32%→88%)
- Colab T4, one training session

### Path B: Ship a fashion-specific segmenter (T-088)
- Replace u2netp entirely with a garment-trained segmentation model
- Options: fine-tuned U²-Net (full, ~176MB too big), distilled SAM2, or a MobileNet-based segmenter
- Same 6MB envelope target
- This is the permanent fix — the flywheel data makes it possible

### Path C: Improve the fallback UX while A/B build
- When the mask is bad, the current fallback is silent (just shows the full photo)
- Add visible coaching: "Couldn't separate the background — try a plainer surface" (T-087's original ask, partially shipped)
- Guide the user toward better capture conditions (plain surface, good lighting, contrast)

## Acceptance

- Cutout quality on non-white backgrounds measurably improved (audit-pass rate on Fashionpedia street crops)
- Or: fashion-specific segmenter shipped in the 6MB envelope
- Runtime fallback UX honest (tells the user when the cutout failed)
- Test Lab rider captures on a textured background
