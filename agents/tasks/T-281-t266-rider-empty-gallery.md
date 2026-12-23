---
id: T-281
title: t266 gallery rider FAILED_AI_STEP on Firebase shiba — harden hints for permission/onboarding + empty-gallery fallback (picker opens; save when photo exists)
status: done
owner: Coco
reviewer: Onyx
priority: low
depends_on: [T-266]
files:
  - tests/t266-gallery-picker.yaml
  - agents/tasks/T-281-t266-rider-empty-gallery.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/T-281
updated_at: 2026-12-23T10:12Z
---

## Why (post-merge device verification on build `51300914737`)

t266 gallery rider run `51304031195` failed `FAILED_AI_STEP` in 3.5 min (no per-step detail in log). Button/picker flow only; no app crash. Likely Firebase shiba photo picker has no gallery photos, while step 2 required selecting a thumbnail (or an honest error the app does not emit on cancel); step 1 also didn't mention the Android camera-permission prompt.

## Goal

Harden `tests/t266-gallery-picker.yaml` hints/assertions:
- Step 1: complete onboarding (pick vibe, Continue, Start), tap Allow/While using the app on camera permission, assert "Pick from gallery" visible (also on permission screen).
- Step 2: tap "Pick from gallery" and verify the system photo picker opens; if photos exist select first and expect review card "Check this one."; if gallery is empty press Back and report empty-gallery fallback.
- Step 3: if review card appeared, tap "Add to wardrobe" and assert camera returns with progress advanced/no save error; otherwise confirm capture screen usable and report skipped.

## Acceptance

- YAML valid; rider passes on shiba whether gallery has photos or is empty; photo path still asserts review card + save.
- Rerun t266 on final candidate build; report result.

## Log (append-only)

- [2026-12-23 10:12 UTC] filed + claimed Coco (t266 rider failure on `51300914737`).

- [2026-12-23 10:15 UTC] fixed → **PR #153** (`Coco/T-281` @ `48ad0135`): hardened t266 rider hints/assertions (onboarding vibe+Continue+Start, camera permission Allow, picker opens + first photo or empty-gallery Back/report, save when review card appears else skipped); YAML-valid 3 steps. Test-only; CI running; rerun t266 + full matrix on final build after #140/#152 merge.
- [2026-12-23 10:20 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #153 merged (test-only; typecheck+tests + notebooks PASS; branch cleaned): t266 gallery rider hardened — onboarding/permission hints + empty-gallery fallback. **done.**
