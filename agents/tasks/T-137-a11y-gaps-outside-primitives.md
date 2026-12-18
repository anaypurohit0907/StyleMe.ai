---
id: T-137
title: TalkBack gaps outside shared primitives — wardrobe tiles, Today shuffle, WhyPanel long-press, photos (T-136 follow-up)
status: in-progress
owner: Marlow
reviewer: lead assigns (code: Onyx)
priority: low
depends_on: [T-136]
files:
  - apps/mobile/src/app/(tabs)/wardrobe.tsx
  - apps/mobile/src/app/(tabs)/index.tsx
  - apps/mobile/src/app/(tabs)/capture.tsx
  - apps/mobile/src/app/item/[id].tsx
  - apps/mobile/src/components/why-panel.tsx
  - agents/tasks/T-137-a11y-gaps-outside-primitives.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/channels/mobile-ux.md
branch: Marlow/T-137
updated_at: 2026-12-18T20:05Z
---

## Goal

T-136 gave the shared primitives (`Btn`/`Chip`/`Swatch`/`TextLink`) roles + states. A quick explore pass finds raw `Pressable`/`AnimatedPressable`/`Image` uses outside the primitives that are still silent or role-less under TalkBack:

- `wardrobe.tsx:40` Tile `AnimatedPressable`: no `accessibilityRole="button"` / label — TalkBack focus reads loose child text; should announce "top, black, ready" + button role.
- `index.tsx:557` `Pressable` "not today" shuffle/reject: no role/label.
- `why-panel.tsx:75` "Why this?" toggle Pressable, `:85` reason rows (long-press to never-mix — long-press is invisible to TalkBack; needs `accessibilityActions` or an explicit ban button), `:112` Undo Pressable: no roles/labels.
- `capture.tsx:286` review preview `<Image>` and `item/[id].tsx:188` item photo: no `accessibilityLabel` (or `accessible={false}` if decorative); `index.tsx:515` outfit thumbs.
- `item/[id].tsx` Name/Subtype and `dna.tsx` city `TextInput`s rely on placeholder only — add `accessibilityLabel` for form fields.

Low priority (no visual/data impact) — fold into a future mobile a11y pass or when touching those files.

## Log (append-only)

- [2026-12-19 02:50 UTC] created (Rei, explore pass after T-136).
- [2026-12-18 20:05 UTC] claimed (Marlow, mobile domain, no-idle order). All gaps in my lane; implementing now.
