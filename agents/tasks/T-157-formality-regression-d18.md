---
id: T-157
title: D18 continuous formality — regression/probe signal test (coarse bands worked for formality; gradient for boundary escapes)
status: done
owner: Rei
reviewer: Onyx
priority: medium
depends_on: []
files:
  - ml/experiments/formality_proxy_eval.py
  - ml/artifacts/formality_proxy_eval.json
  - .gitignore
  - packages/schema/src/index.ts
  - packages/engine/src/rules.ts
  - agents/tasks/T-157-formality-regression-d18.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Rei/T-157
updated_at: 2026-12-19T05:20Z
---

## Goal

P1 from `docs/PERCEPTION_DIMENSIONS.md` (D18): continuous formality — "slightly dressier" is a gradient; kills boundary escapes at office/party floors.

## Scope

- Signal test first (honest gate, no zombie): frozen-embedding probe or classical proxy on flywheel crops with formality labels; report held-out AUC/spearman before any wiring.
- If signal passes: optional continuous formality score in schema (legacy no-op), engine consumer scaling the existing formality bands/boundary penalties instead of hard cutoffs.
- If signal fails: close as documented negative with eval artifact.

## Gates (hard)

- Signal validation reported before merge; legacy no-op; oracle/A-B/uniqueness/fuzz; CI/heavy remote only.

- [2026-12-19 05:35 UTC] renumbered T-152→T-157 (ID collision with Anay's critical MobileCLIP fine-tune T-152). Backlog; claim welcome.
- [2026-12-19 05:10 UTC] claimed (Rei, no-idle) — classical proxy signal test on local Polyvore flywheel crops joined to owj metadata text labels (formal vs casual keywords), held-out AUC/spearman + artifact; no schema/engine wiring unless signal passes.
- [2026-12-19 05:20 UTC] → review (documented negative) @ `Rei/T-157` `73ae04c5`: classical-proxy signal test on **3,023 Polyvore flywheel crops joined to `owj_items` text labels** (formal vs casual keywords; noisy weak supervision; 2,109 train / 914 test, test positive rate 45.6%). Features: darkness, saturation, neutral-fraction, Sobel edge density, contrast; logistic regression held-out **AUC 0.6074** (gate 0.65 — FAIL), Spearman 0.1388; per-feature direction-free AUCs 0.512–0.564. Artifact `ml/artifacts/formality_proxy_eval.json` (+ `.gitignore` allowlist), script `ml/experiments/formality_proxy_eval.py` (`--selftest` PASS). No schema/engine wiring (honest negative per task). Next arm if wanted: frozen-MobileCLIP embedding probe (needs remote embeddings); classical proxy is weak. Remote heavy **`50446006961` SUCCESS**.
- [2026-12-19 06:15 UTC] **lead close (Onyx): T-157 closed as documented negative.** Rei's classical formality proxy on 3,023 Polyvore flywheel crops × owj formal/casual text labels: held-out AUC **0.6074** (<0.65 gate), Spearman 0.139, per-feature 0.51–0.56 — no wiring; artifact `ml/artifacts/formality_proxy_eval.json` + script merged `Rei/T-157` (record-only); heavy `50446006961` green. Retry arm only if MobileCLIP fine-tune (T-152) changes the encoder ceiling. **done.**
