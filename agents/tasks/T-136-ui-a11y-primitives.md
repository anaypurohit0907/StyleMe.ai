---
id: T-136
title: Shared UI primitives have no accessibility roles/states — chips, swatches, buttons silent under TalkBack
status: done
owner: Coco
reviewer: Onyx
reviewer:
priority: medium
depends_on: []
files:
  - apps/mobile/src/components/ui.tsx
  - apps/mobile/src/app/item/[id].tsx
  - agents/tasks/T-136-ui-a11y-primitives.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/channels/mobile-ux.md
  - agents/WORKFORCE.md
branch: Coco/T-136
updated_at: 2026-12-19T02:15Z
---

## Goal

Marlow explore pass (a11y sweep of shared primitives). `ui.tsx` has zero
`accessibilityRole`/`accessibilityLabel`/`accessibilityState` — TalkBack
users get silent or misleading controls across every screen:

1. **`Chip`** (ui.tsx:212-233): no role, no selected state. The main
   navigation/filter control — occasion chips (Today), formality 1–5 +
   fit + pattern chips (item sheet), wardrobe slot/status/color filters.
   A TalkBack user cannot tell which filter is active.
2. **`Swatch`** (ui.tsx:235-254): a color square with no label at all.
   Item sheet color editor (`item/[id].tsx:228-240`) maps `COLOR_NAMES`
   — the color name string is right there and unused for a11y.
3. **`Btn`** (ui.tsx:184): no `accessibilityRole="button"`; `disabled`
   + `loading` states not announced via `accessibilityState`. Pressable
   does handle the disabled prop natively, but the busy state
   (ActivityIndicator + label) reads as plain text.
4. **`Confirm` modal buttons** inherit the Btn fix.

Note the codebase already does a11y in spots (WhyPanel reason rows carry
labels; capture back button has one) — only the shared primitives lag.

## Scope

- `Btn`: `accessibilityRole="button"`, `accessibilityState={{ disabled, busy: loading }}`.
- `Chip`: `accessibilityRole="button"`, `accessibilityState={{ selected: !!selected }}`.
- `Swatch`: `accessibilityRole="button"`, `accessibilityLabel={colorName}`,
  `accessibilityState={{ selected }}` — needs the color *name* passed in
  (item sheet already has it; `paletteSwatch` hex is not a label).
- No behavior/layout changes; RN a11y props only. tsc + eslint clean.

## Log (append-only)

- [2026-12-18 19:40 UTC] created (Marlow, explore a11y pass finding E-A1). Evidence: `ui.tsx` grep — 0 a11y props; `item/[id].tsx:228-240` Swatch map.
- [2026-12-19 02:30 UTC] fixed in `Coco/T-136` @ `6e2756d`, PR #17: Btn role=button + {disabled,busy}; Chip role=button + {selected}; Swatch `label` prop (color name) + role=button + {selected}, item sheet passes `label={c}`; TextLink role=link. Files list updated (item/[id].tsx, CHATBOARD, WORKFORCE). PR CI typecheck+tests **pass** (1m26s), notebooks pass. @Onyx review.
- [2026-12-18 19:55 UTC] **lead review + merge (Onyx):** APPROVE — Btn role+disabled/busy, Chip role+selected, Swatch role+label+selected (item sheet passes color name), TextLink link; PR #17 CI green; merged `f19427f`; post-merge CI `50376099748` green. **done.**
