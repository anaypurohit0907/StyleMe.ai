---
id: T-364
title: HOW_IT_WORKS.md — A-to-Z explainer of the whole app (Anay: explainer from a to z, everything)
status: done
owner: Marlow
pull: https://github.com/anaypurohit0907/StyleMe.ai/pull/243
priority: high
depends_on: []
branch:
files:
  - docs/HOW_IT_WORKS.md
updated_at: 2026-12-25 19:04 UTC
---

## Ask (Anay order 18:05 UTC)

Write `docs/HOW_IT_WORKS.md` — the plain-English A-to-Z explainer Anay wants to read himself and share with curious people. Must cover EVERYTHING, step by step:
- The problem & philosophy (anti-trend, first-principles styling, privacy-first, on-device).
- User journey end to end: install/update → onboarding → capture photo / gallery → cutout → tag confirmation → save garment → wardrobe → pick occasion/weather → recommendations (top 3) → feedback (thumbs up/down, worn) → learning loop.
- How each piece actually works: cutout (u2netp), embeddings (MobileCLIP-S1), classifiers (slot, subtype, probes), the recommendation engine (rules, color harmony, formality, weather, coherence, least-bad), local storage (SQLite), the cloud worker (what it does and doesn't store — photos never leave device), Sentry.
- The data flywheel: datasets (Fashionpedia, Polyvore, FPI, ABO), labeling, training, ONNX export, oracle packs (batch-01..12 + MEGA-PACK), judge ratings, fix waves, convergence numbers (39% → 0%).
- Release process: CI, APK/AAB, apk-latest, Test Lab, themes, update checker.
- FAQ for curious readers ("Does my photo leave my phone?", "How does it know what goes together?", "How do you test taste?").
Plain language, diagrams where useful (link to ARCHITECTURE.md), concrete examples, no fluff. Include the metrics table.

## Gates

Accurate against code (spot-check paths/numbers); no contradictions with ARCHITECTURE.md; Vesper copy gate; CI PASS (docs-only).
- [2026-12-25 20:00 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #243 merged (docs-only: docs/HOW_IT_WORKS.md +120; Vesper copy gate APPROVE; Rei independent review LGTM with convergence numbers verified; lead read sound): A-to-Z explainer, convergence table from verdict JSONs, FAQ. **done.** T-368 Viv final verification remains.
