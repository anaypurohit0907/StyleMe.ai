---
id: T-277-onboarding-input-limits.md
title: Onboarding input fuzz — unbounded name/city/words TextInputs; Back remains tappable while Start is saving
status: in-progress
owner: Yves
reviewer: Onyx
priority: low
depends_on: []
files:
  - apps/mobile/src/app/onboarding.tsx
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Yves/T-277
updated_at: 2026-12-23T09:45Z
---

## Why (Coco QoL/UX-fuzz pass, Anay order)

Onboarding name/city/words inputs have no maxLength; paste-bombing a huge string bloats metaSet/tone detection (and city geocode). Back is not disabled while saving is true, so tapping Back during finish() changes step state while writes are in flight.

## Goal

Add sensible maxLength caps (name 64, city 64, words 280) matching schema limits, disable Back while saving, and keep the existing T-118 onboarded-last ordering + error copy.

## Acceptance

- Inputs stop at caps; Back disabled while Start is loading; finish still succeeds/fails with existing messages.
- CI + arm64; onboarding rider t122 passes.

## Log (append-only)

- [2026-12-23 08:55 UTC] filed (Coco, QoL/UX-fuzz pass).
