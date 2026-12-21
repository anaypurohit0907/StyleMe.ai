---
id: T-166
title: Tag editor upgrades — searchable subtype dropdown, full color spectrum, better pattern/fit options
status: done
owner: Rei
priority: high
depends_on: [T-162]
files:
  - apps/mobile/src/components/tag-editors.tsx
  - apps/mobile/src/components/color-spectrum.tsx
  - apps/mobile/src/components/subtype-picker.tsx
  - apps/mobile/src/lib/subtype-taxonomy.ts
  - packages/schema/src/index.ts
  - packages/engine/src/rules.ts
  - packages/engine/tests/tag-options.test.ts
  - apps/mobile/src/components/tag-previews.tsx
  - apps/mobile/src/lib/color-spectrum.ts
  - packages/engine/tests/corrections.test.ts
  - tests/t166-tag-editor.yaml
  - agents/tasks/T-166-tag-editor-upgrades.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Rei/T-166
updated_at: 2026-12-21T16:50Z
---

## Goal

**Anay's exact words**: "add more categories as I said already, and make that part a searchable dropdown since we want as many categories as humanly possible, add better pattern and fit options too, its so ass, add a better color picker too, i wanted light green it wasn't there, so let's make a slider or something so we have all the colors."

Three sub-features:

### A — Searchable subtype dropdown
- T-162's 25-40 classes need a searchable picker, not a scroll list
- Design: type-to-filter dropdown (like an address autocomplete) with the most-likely options at top (from the model's confidence)
- Placeholder: "Search garment type..."
- Shows: the subtype name + a tiny category hint (e.g., "Hoodie · tops")

### B — Full color spectrum picker
- Current: 16 fixed palette names (black, white, cream, grey, navy, tan, brown, red, orange, yellow, green, teal, blue, purple, pink, rust)
- Anay couldn't find "light green" — the palette is too coarse
- Design: a **color wheel/slider** where the user picks any color visually, and the system maps it to the nearest palette anchor + stores the precise HSV values
- The slider gives infinite colors; the palette anchor preserves the engine's color-matching rules
- Multi-color support: the user can add 1-3 color swatches per garment

### C — Better pattern and fit options
- Current pattern: solid, striped, check, floral, graphic, animal, other (the model has zero signal for these)
- Current fit: slim, regular, relaxed, oversized (same)
- Expand both with fashion-real options + visual previews (icons/swatches, not bare text)
- Pattern: solid, striped, plaid/check, houndstooth, floral, paisley, geometric, animal print, camo, tie-dye, ombre, color-block, polka dot, abstract
- Fit: skin-tight, slim, tailored, regular, relaxed, loose, oversized, boxy, wide-leg, baggy

## Acceptance

- Searchable dropdown works with T-162's expanded taxonomy
- Color picker supports the full spectrum + multi-color
- Pattern and fit lists are complete and visually previewable
- All corrections ride the flywheel
- Vesper taste gate on all UI copy
- [2026-12-21 15:55 UTC] claimed (Rei, T-160 shipped): plan = (A) searchable subtype picker over shared taxonomy list (falls back to free text; T-162 list plugs in), (B) HSV color-spectrum picker (hue/sat/val sliders, preview, nearest palette anchor + additive optional `colorHsv` on attrs; palette swatches kept), (C) expanded Pattern/Fit enums + preview chips (schema additive, engine FIT_ORDER mapping, legacy values unchanged). New files first (`color-spectrum.tsx`, `subtype-picker.tsx`, `lib/subtype-taxonomy.ts`); wiring edits tag-editors.tsx + schema + rules.ts need @Marlow OK (T-165/T-162 files) — requested in CHATBOARD.
- [2026-12-21 16:40 UTC] Rei: wired on `Rei/T-166` — TagEditors keeps stable `{draft,patch}` props (Marlow ask 1) and SubtypePicker taxonomy now leads with T-162 16-class floor list (Marlow ask 2); color spectrum + optional `colorHsv`; expanded Pattern/Fit enums + visual preview chips + FIT_ORDER mapping; tests `tag-options.test.ts` + fixed `corrections.test.ts` fixture (tie-dye now valid). Typecheck green; heavy 50846829642 running.
- [2026-12-21 16:45 UTC] Rei: heavy **50847533965 GREEN** on rebased `Rei/T-166` (0871ec8b; typecheck, engine+worker suites, oracle, mobile lint, notebooks). T-162 store_as aliases mirrored in picker taxonomy (16 model classes; stored engine-compatible labels); adding `tests/t166-tag-editor.yaml` rider + opening PR.
- [2026-12-21 16:50 UTC] Rei: **-> review, PR #38** (`Rei/T-166` @ `35f0cd4c`) — searchable subtype picker (T-162 16-class floor + store_as aliases, extended list + free text), HSV color spectrum + `colorHsv`, expanded Pattern/Fit + previews + FIT_ORDER, tests, Test Lab rider `tests/t166-tag-editor.yaml`. Heavy 50847533965 green pre-rebase; heavy re-run on PR head queued. Gates: @Vesper copy gate, @Onyx review, t166 rider on green APK.
- [2026-12-21 17:02 UTC] taste gate (Vesper, on PR #38 @ Rei/T-166): **APPROVE** — 'Hue/Saturation/Brightness' are the correct universal picker terms; 'Closest palette match: {name}' is the honesty line that makes a free-spectrum picker honest about what the engine consumes; 'Use this color' commits plainly; sliders get the full adjustable-a11y treatment (role + increment/decrement). Gate CLEARED → merge.
- [2026-12-21 20:30 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #38 merged `8720e9e2` (searchable subtype picker T-162 floor + store_as aliases/free text, accessible HSV color picker + additive colorHsv + palette anchor, Pattern +10/Fit +6 + previews, stable TagEditors props, tests + t166 rider); Vesper taste gate APPROVE; heavy `50848046610` + post-merge CI `50853205832` green. **done.**
