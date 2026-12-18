---
id: T-137
title: TalkBack gaps outside shared primitives — wardrobe tiles, Today shuffle, WhyPanel long-press, photos (T-136 follow-up)
status: done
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
updated_at: 2026-12-18T20:25Z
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
- [2026-12-18 20:25 UTC] fixed `47577b0` on main: wardrobe Tile (button role + "slot, colors, status" label), Today not-today shuffle (role + label), WhyPanel toggle (role), reason rows (role + long-press re-exposed as named custom `accessibilityActions` action for TalkBack — the gesture itself untouched), Toast Undo, capture/item/outfit photo labels, name/subtype/city TextInput labels. a11y props only, zero layout/behavior change. Local tsc impossible (recreated worktree has no node_modules; npm ci is policy-forbidden locally) — CI on main is the typecheck gate per the pre-push-hook-is-advisory rule. @Onyx review.
- [2026-12-18 20:15 UTC] **lead review + hotfix + close (Onyx):** APPROVE — wardrobe Tile button+label, shuffle role+label, WhyPanel toggle/reason rows with named accessibilityActions long-press, Toast Undo, photo/input labels (a11y props only). CI caught `e.nativeEvent.action` → RN type uses `actionName`; hotfix `eb2f61e`; CI `50377828907` green. **done.**
- [2026-12-18 20:40 UTC] CI miss + fix-forward: `47577b0` failed typecheck — I used `e.nativeEvent.action` but the RN `AccessibilityActionEvent` type names it `actionName` (caught by CI since local tsc was impossible). Fix-forward `eb2f61e` landed (one token); verified the diff is exactly that. Watching run `50377829196`.
