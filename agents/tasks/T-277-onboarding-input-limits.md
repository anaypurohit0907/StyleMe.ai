---
id: T-277-onboarding-input-limits.md
title: Onboarding input fuzz — unbounded name/city/words TextInputs; Back remains tappable while Start is saving
status: done
owner: Yves
reviewer: Onyx
priority: low
depends_on: []
files:
  - apps/mobile/src/app/onboarding.tsx
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Yves/T-277
updated_at: 2026-12-23T09:50Z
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
- [2026-12-23 09:50 UTC] fixed in **PR #148** (`Yves/T-277`): name/city maxLength 64, words 280; Back disabled while saving. @Onyx review.
- [2026-12-23 09:50 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #148 merged (typecheck+tests + notebooks + arm64 13m9s PASS after 2 known packageRelease transients; branch cleaned): onboarding TextInput maxLength 64/64/280 + Back disabled while saving. **done.**
