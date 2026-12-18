---
id: T-113
title: P0 style register + shoe style class — signal test → 6MB heads → engine consumers
status: backlog
owner: Sable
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
branch: Sable/T-113
updated_at: 2026-12-18T13:20Z
---

## Goal

Ship T-109 P0 D1/D2 — style register (workwear/street/athleisure/evening/boho/minimal/heritage) + shoe style class (sneaker/loafer/boot/dress/sandal/athletic) — the widest killers (G1–G4, G9, F-O6).

## Phases

1. **Phase A signal test first:** frozen-embedding probes on flywheel crops with Polyvore text weak labels (style_register 9.2% = ~23k items; shoe_class 61.9% within shoes = ~27.7k shoe items) + Fashionpedia nickname/opening/finishing labels; T-107 `fabric_probe.py` remote-VM pattern. Honest gate: zero-signal = documented negative, no zombie.
2. **Phase B heads:** if signal holds, ≤6MB ONNX heads trained on Colab (coarse bands — formality precedent), parity verified, audit-pass threshold for auto-labels; coordinate schema optional fields.
3. **Engine consumers:** `registerPenalty(items, occasion, tempC)` beside `occasionTastePenalty`; shoe class extends `shoeBottomCompatible` + party/office shoe-class floor. Gates: both Anay verdict sets hold, A/B ≥40%, uniqueness floor, fuzz; CI/heavy remote only.
