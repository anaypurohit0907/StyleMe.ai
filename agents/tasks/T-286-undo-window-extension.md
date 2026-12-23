---
id: T-286
title: QoL — extend pick Undo toast window 6s→12s (t278 AI-latency flake + human UX)
status: done
owner: Rei
priority: medium
depends_on: []
files:
  - apps/mobile/src/app/(tabs)/index.tsx
  - tests/t278-undo-wear-pick.yaml
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
  - agents/tasks/T-286-undo-window-extension.md
branch: Rei/T-286
updated_at: 2026-12-23 18:12 UTC
---

## Why

Candidate 51368115699 (T-284+T-285+T-282) matrix: 13/14 PASS; t278 failed `FAILED_AI_STEP` 3× (incl fixed-YAML rerun2 `51400325514`) while pick/undo code is identical to 51315161337 where t278 passed (`51346799612`). Firebase AI step latency often exceeds the 6s Undo toast window; humans also benefit from a longer undo window (10–12s is standard for undo snackbars). The double-tap step was already dropped from the rider (T-278 follow-up 3a1c14b5).

## Plan

- `UNDO_WINDOW_MS` 6000 → 12000 in `apps/mobile/src/app/(tabs)/index.tsx` (toast copy unchanged; no new user-facing strings).
- `tests/t278-undo-wear-pick.yaml`: hint says toast auto-hides after ~12s (matches new window); keep single-tap Undo per pick.
- CI + arm64; no Vesper copy gate needed (timing only; copy unchanged).

## Log (append-only)

- [2026-12-23 18:10 UTC] filed + claimed (Rei — Coco matrix decision input; ready for next build whether lead publishes 13/14 or waits for 14/14).
- [2026-12-23 18:12 UTC] implemented: `UNDO_WINDOW_MS = 12000` (comment updated); t278 rider hints `~6s` → `~12s`. Branch `Rei/T-286`; PR up for CI/arm64 + lead review.
- [2026-12-23 18:30 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #158 merged (typecheck+tests + notebooks + arm64 10m2s PASS; branch cleaned): `UNDO_WINDOW_MS` 6000→12000 + t278 rider hints ~6s→~12s; no copy change. Next build. **done.**
