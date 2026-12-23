---
id: T-269
title: Wardrobe renders all tiles in a ScrollView — 200-item wardrobes mount every image + animation at once
status: done
owner: Yves
reviewer: Onyx
priority: medium
depends_on: []
files:
  - apps/mobile/src/app/(tabs)/wardrobe.tsx
  - agents/tasks/T-269-wardrobe-scrollview-200-items.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Yves/T-269
updated_at: 2026-12-23T08:45Z
---

## Why (UX fuzz pass #1, Yves)

`wardrobe.tsx` renders `<Scroll>{shown.map((g, i) => <Tile …>)}</Scroll>` —
ScrollView mounts ALL tiles (each an Animated.View with FadeInDown entering +
Image) at once. At the 60+ onboarding target and the 200-item stress case
(Anay's UX-fuzzing list) that is hundreds of live images + animation nodes →
scroll jank and memory pressure. Fix: FlatList (numColumns=2) or windowed
rendering; keep the existing grid styling / press feedback / reduced-motion
entering on first view only.
- [2026-12-23 08:45 UTC] fixed in **PR #142** (`Yves/T-269`): FlatList windowed 2-col grid (header block keeps title/depth/chips/All-washed/loading+error+empty states; initialNumToRender 12, windowSize 7, removeClippedSubviews; odd last tile half-width; dark tab-bar padding preserved). @Onyx review.
- [2026-12-23 08:50 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #142 merged `34e81ec1` (typecheck+tests + notebooks + arm64 13m34s PASS; branch cleaned): wardrobe grid → FlatList windowed 2-col with header block (all states preserved, odd tile half-width, dark tab-bar padding); branch cleaned. **done.**
