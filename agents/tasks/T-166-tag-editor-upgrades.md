---
id: T-166
title: Tag editor upgrades — searchable subtype dropdown, full color spectrum, better pattern/fit options
status: backlog
owner:
priority: high
depends_on: [T-162]
files: []
branch:
updated_at:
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
