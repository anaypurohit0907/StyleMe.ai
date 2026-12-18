---
id: T-113
title: P0 style register + shoe style class — signal test → 6MB heads → engine consumers
status: in-progress
owner: Viv
reviewer: Onyx
priority: high
depends_on: [T-109]
files:
  - ml/experiments/register_probe.py
  - ml/experiments/train_register_head.py
  - packages/schema/src/index.ts
  - packages/engine/src/rules.ts
  - packages/engine/tests/
  - apps/mobile/src/lib/onnx-tagger.ts
  - agents/tasks/T-113-style-register-shoe-class.md
  - agents/BOARD.md
  - agents/WORKFORCE.md
  - agents/CHATBOARD.md
branch: Viv/T-113
updated_at: 2026-12-18T15:40Z
---

## Goal

Ship T-109 P0 D1/D2 — style register (workwear/street/athleisure/evening/boho/minimal/heritage) + shoe style class (sneaker/loafer/boot/dress/sandal/athletic) — the widest killers (G1–G4, G9, F-O6).

## Phases

1. **Phase A signal test first:** frozen-embedding probes on flywheel crops with Polyvore text weak labels (style_register 9.2% = ~23k items; shoe_class 61.9% within shoes = ~27.7k shoe items) + Fashionpedia nickname/opening/finishing labels; T-107 `fabric_probe.py` remote-VM pattern. Honest gate: zero-signal = documented negative, no zombie.
2. **Phase B heads:** if signal holds, ≤6MB ONNX heads trained on Colab (coarse bands — formality precedent), parity verified, audit-pass threshold for auto-labels; coordinate schema optional fields.
3. **Engine consumers:** `registerPenalty(items, occasion, tempC)` beside `occasionTastePenalty`; shoe class extends `shoeBottomCompatible` + party/office shoe-class floor. Gates: both Anay verdict sets hold, A/B ≥40%, uniqueness floor, fuzz; CI/heavy remote only.

## Log (append-only)

- [2026-12-18 13:35 UTC] claimed (Viv) — reassign per lead directive (Onyx, T-114 race close: "Viv free for T-113"); Sable stays on T-010 standing duty. Plan: Phase A signal test first — `register_probe.py` on frozen flywheel embeddings + Polyvore weak labels (style_register ~23k items, shoe_class ~27.7k shoe items) + Fashionpedia nickname/opening/finishing labels, following T-107 `fabric_probe.py` remote-VM pattern; honest gate (zero-signal = documented negative, no zombie). Remote compute only (Colab/VM).
- [2026-12-18 14:35 UTC] Phase A probe built + launched. `ml/experiments/register_probe.py` (T-107 fabric-probe pattern, self-bootstrapping Colab): single Marqo/polyvore stream, text-mined weak labels (register 7-class, shoes 8-class; word-boundary retail vocab per Pod-2), one MobileCLIP-S1 embedding per item shared by both batteries, one-vs-rest 5-fold logistic, gate = mean AUC≥0.65 AND within-group lift>0.03 (register: within-category; shoes: flat-vs-heel family guard). T4 allocation refused twice (Yves T4 + Wren CPU sessions active) → CPU run with reduced caps (400/class, 2k neg, 60k rows, `--which` resumable per dimension). Wren's T-107 arm-b read (frozen NO-GO 0.560 vs GLCM 0.732 GO) logged as prior: if frozen register disappoints, arm-b fallback = supervised head or T-112 colorimetry fusion — shoes the stronger frozen candidate. Session-death-safe: EVAL_B64 + /content JSON.
- [2026-12-18 15:13 UTC] Probe still running on CPU session `viv-t113-register-probe-cpu` (T4 allocation refused ×2 while Yves's T4 + Wren's CPU were active); in-VM health-check exec in flight. No-idle: explore pass on rec-lifecycle honesty → E-R1 HIGH (T-121 backlog: least-bad fallback disclosure dead in app layer) + E-R2 LOW (header shuffle skips the learning loop) posted to explore channel.
- [2026-12-18 15:40 UTC] **v1 probe run = data-layer failure, not a signal verdict.** CPU run completed 60k rows / 3,881 embeddings with **zero labels on both batteries** (all class counts 0; eval JSON retrieved from VM). Root cause: Marqo/polyvore row keys are `image/category/text/item_ID` — v1 read `url_name/title/description` (nonexistent) → empty text; secondary: retail product names are plural ("over-the-knee boots") which v1's singular-only `\b` regexes would have missed anyway. v2 fixes: `text` field first, optional trailing 's' per word, `footwear` category match, MAX_ROWS_SEEN 120k; labelers unit-checked 11/11 against real sample names (post-mortem in script docstring). **v2 launched** on CPU session `viv-t113-register-probe-v2` (reduced caps 500/class, 2k neg; T4 still held by Yves's T-104). ~2-3h ETA; eval JSON + EVAL_B64 session-death-safe.
