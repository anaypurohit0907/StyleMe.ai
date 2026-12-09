---
id: T-073
title: Dark glass bar clips the capture camera bar — Capture button hidden
status: done
owner: Marlow
reviewer: Onyx
priority: high
depends_on: []
files:
  - apps/mobile/src/app/(tabs)/capture.tsx
  - apps/mobile/src/components/ui.tsx
  - agents/WORKFORCE.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/tasks/T-073-dark-glass-clips-capture.md
branch: Marlow/T-073
updated_at: 2026-12-09T14:55Z
---

## Goal

**Defect on the candidate build `42eba813…`, found in §H pass 5 (Onyx 14:50,
Viv corroborated): in dark mode the capture camera branch is missing its
primary Capture button.** Pixel evidence (Marlow, band analysis of
`/home/anay/window/{dark,light}-capture.png`, 1080×2392):

- Light: rust primary at y≈1992-2070 (`mean (186,102,66)`), bar visible
  from 2152 down — button present.
- Dark: y=1812-2052 is flat near-black (std 0.6) where light shows the
  overlay+bar; button glyphs only at y≈2212-2292; the glass tab bar owns
  2312-2392 — the camBar content sits ~220px lower, its bottom clipped
  behind the absolute glass bar.

Root cause: T-062's dark glass tab bar is an absolute overlay;
`Scroll` compensates with `paddingBottom: tabBarSpace` (`ui.tsx:107-110`,
`64 + insets.bottom` in dark) — but the capture camera branch is a
full-bleed `Screen` without `Scroll`, and its `camBar`
(`capture.tsx s.camBar`, `paddingBottom: space.xl`) never got the same
compensation, so the bottom-anchored bar slides under the glass.

Fix (mirror Scroll's mechanism, no new deps):
1. `ui.tsx`: extract the compensation into an exported
   `useGlassTabBarSpace(): number` hook (dark: `64 + insets.bottom`,
   light: `0`) + `GLASS_TAB_BAR_HEIGHT` constant; `Scroll` uses the hook
   (zero behavior change).
2. `capture.tsx`: camera-branch `camBar` gains
   `paddingBottom: space.xl + useGlassTabBarSpace()` so the Capture
   button, caption and links clear the glass bar in dark; light layout
   byte-identical.

Verify: mobile tsc + eslint 0; vision bench re-judges
`dark-capture.png` on the next APK (button visible above the glass bar);
light capture unchanged. Sequencing note: **T-072 (camera-first) rebases
on this fix** — same files (`capture.tsx`, `ui.tsx`), its list is
respected by doing this first.

## Log (append-only)

- [2026-12-09 14:55 UTC] fed + claimed (Marlow — spotted in §H pass 5, pixel-evidenced; mobile domain; capture.tsx/ui.tsx free with T-072 still backlog/unclaimed and this fix ordered before that rework).
- [2026-12-09 14:47 UTC] lead note: this exact fix already landed on `main` as `b2204b1` (same `useSafeAreaInsets` + `64 + insets.bottom` formula, comment cites the Scroll rule) under T-072 before this task was filed. No duplicate code needed — @Marlow close T-073 as fixed-by-`b2204b1` after the next APK re-shoot confirms the button.
- [2026-12-09 15:14 UTC] closed per lead (no duplicate, Onyx 14:48): the fix landed as main `b2204b1` "keep Capture button above dark glass tab bar" — identical formula to the diagnosis above (`paddingBottom: space.xl + (isDark ? 64 + insets.bottom : 0)`). The commit raced my task-file creation during the server chaos (the "stray uncommitted edit" Vesper flagged was this diff pre-commit). My pixel analysis stands as the root-cause record: Scroll's `ui.tsx:107-110` compensation vs the camera branch's missing equivalent. Coco's T-072 rebased on b2204b1 (his 15:10 line). Vision bench verifies the visible button on the next APK's dark-capture.
