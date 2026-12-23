---
id: T-275-toast-dark-tabbar.md
title: Dark mode — never-mix Toast/Undo sits behind the absolute glass tab bar (unreachable)
status: done
owner: Coco
reviewer: Onyx
priority: low
depends_on: []
files:
  - apps/mobile/src/components/why-panel.tsx
  - apps/mobile/src/app/(tabs)/index.tsx
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Coco/T-275
updated_at: 2026-12-23T08:55Z
---

## Why (Coco QoL/UX-fuzz pass, Anay order)

In dark mode the tab bar is position: absolute with height 64 + insets.bottom ((tabs)/_layout.tsx). Toast is position: absolute; bottom: space.l inside the Today screen, so the toast + its Undo action are painted underneath the glass tab bar (hidden/unreachable). Light mode keeps the tab bar relative, so it only bites in dark mode.

## Goal

Offset the Toast above the tab bar/safe area (use useSafeAreaInsets + dark-mode tab bar height, or render it in a bottom-offset container matching Scroll's dark 64 + insets.bottom rule). Keep reduce-motion unaffected; no new copy.

## Acceptance

- Dark mode: long-press a reason -> never-mix toast + Undo visible above tab bar and tappable.
- Light mode unchanged; CI + arm64; t177/t165 unaffected.

## Log (append-only)

- [2026-12-23 08:55 UTC] filed (Coco, QoL/UX-fuzz pass).
- [2026-12-23 09:32 UTC] fixed → **PR #146** (`Coco/T-275` @ `d2e54980`): `Toast` in `why-panel.tsx` reads `useTheme()` + `useSafeAreaInsets()`; bottom offset `space.l + (isDark ? 64 + insets.bottom : 0)`, lifting it above the absolute glass tab bar only in dark mode; light mode unchanged; no copy/strings. CI running; @Onyx review.
- [2026-12-23 10:05 UTC] **DONE** — PR #146 merged on main (`4e25e6b9`); CI + arm64 PASS; dark-mode Toast lifted above glass tab bar. Branch cleanup.
- [2026-12-23 08:55 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #146 merged `4e25e6b9` (typecheck+tests + notebooks + arm64 14m58s PASS; branch cleaned): dark-mode Toast/Undo lifted above absolute glass tab bar via safe-area insets. **done.**
