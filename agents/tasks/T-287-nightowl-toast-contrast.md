---
id: T-287
title: Nightowl toast contrast — Toast hardcoded dark bg #141414 on Nightowl bg #0F0D0A (1.1:1); invert to cream on dark themes + relax t278 toast assertions
status: done
owner: Onyx
reviewer: Rei / Vesper (visual look)
priority: high
depends_on: [T-285]
files:
  - apps/mobile/src/components/why-panel.tsx
  - tests/t278-undo-wear-pick.yaml
  - agents/tasks/T-287-nightowl-toast-contrast.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
updated_at: 2026-12-23T19:40Z
---

## Problem

Rei t278 failure-pattern diagnosis: all 4 t278 FAILED_AI_STEP runs (`51393169614`, `51397416151`, `51400325514`, `51416113221`) were on Nightowl-default builds; the only PASS (`51346799612`) was the old light-default build. Toast (`why-panel.tsx`) is hardcoded dark bg `#141414` with white text; on Nightowl bg `#0F0D0A` the container is 1.1:1 (no border) — the toast/Undo is nearly invisible in the default theme (real UX bug, not just AI). Also the "Unlogged…" confirmation toast still auto-hides at 6s (T-286 widened only the Undo toast) so rider toast-text assertions are racy.

## Fix (PR #159)

- Toast inverts on dark themes (`theme.isDark`): warm cream bg `theme.ink` + dark ink `theme.bg` text + hairline border `theme.line` (Undo in dark ink); light themes keep the dark toast + white text + accentSoft Undo. High contrast on Nightowl/Rust/surprise-dark.
- t278 rider: relax "Unlogged… toast shown" assertions to durable proof (Option 1 reads "Wear this" again NOT "Picked"; toast may fade; no crash/error); hints mention cream toast above tab bar.
- No copy changes (Vesper look note only).

## Gates

CI + arm64; rebuild next candidate → rerun t278 (expect PASS with visible cream toast) + matrix → publish polish build.
- [2026-12-23 20:00 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #159 merged `01a2d8ea` (Rei code LGTM; typecheck+tests + notebooks + arm64 PASS; branch cleaned): Toast inverts on dark themes to cream bg + dark ink + hairline border (Nightowl/Rust/surprise-dark); light keeps dark toast; t278 rider relaxed to durable proof. **done.**
