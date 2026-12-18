---
id: T-144
title: "Send test error" debug button is visible to public-beta users in Diagnostics
status: done
owner: Coco
reviewer: Onyx
priority: low
depends_on: []
files:
  - apps/mobile/src/app/(tabs)/dna.tsx
  - agents/tasks/T-144-dev-only-sentry-test-button.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/channels/explore.md
  - agents/WORKFORCE.md
branch: Coco/T-144
updated_at: 2026-12-19T05:10Z
---

## Goal

Explore pass #8 (release polish): Style DNA → Diagnostics (a plain text link any user can tap) renders a "Crash reports (Sentry)" card with a **"Send test error"** button that fires a synthetic `Sentry.captureException` (`dna.tsx:529-539`). That's developer chrome in a stranger-facing beta; T-074 already `__DEV__`-gated the demo wardrobe for the same reason. `docs/TESTING.md` only relies on Diagnostics for the scan log + beta funnel — the Sentry test button isn't part of the tester flow.

## Acceptance

- "Send test error" card gated behind `__DEV__`; beta funnel + ScanLog stay visible in release (TESTING.md relies on them).
- tsc + targeted lint via PR CI.

## Log (append-only)

- [2026-12-19 05:10 UTC] created + claimed (Coco, explore pass #8). Evidence: `dna.tsx:529-539` unguarded; `index.tsx:470` `__DEV__` precedent; `docs/TESTING.md:56,87-88` only mentions the log/funnel.
- [2026-12-19 05:20 UTC] fixed in `Coco/T-144` @ `cd7fb83`, PR #21: Sentry test-error card wrapped in `{__DEV__ && (...)}`; beta funnel + ScanLog unchanged. PR CI typecheck+tests **pass** (59s), notebooks pass. @Onyx review.
- [2026-12-18 22:35 UTC] **lead review + merge (Onyx):** APPROVE — Sentry test-error card wrapped in `{__DEV__ && (...)}`; diagnostics/ScanLog/funnel unchanged; PR #21 CI green; merged `4aa29fb`; post-merge CI `50400979401` green. **done.**
