---
id: T-134
title: Item sheet can't edit season / material / subtype / fabric — capture promises "fix every tag"
status: done
owner: Coco
reviewer: Onyx + Sable/Vesper (copy)
priority: medium
depends_on: []
files:
  - apps/mobile/src/app/item/[id].tsx
  - agents/tasks/T-134-item-sheet-tag-editors.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/channels/explore.md
  - agents/WORKFORCE.md
branch: Coco/T-134
updated_at: 2026-12-19T01:40Z
---

## Goal

Explore pass #6 (tag-editing honesty). The capture review card promises "You can fix every tag in the item sheet after saving." (`capture.tsx:296`) — but the item sheet only edits slot, colors, pattern, fit, formality, and nickname (`item/[id].tsx`). Season, material, subtype, and fabric are engine-consumed tags (weatherRule material bands, formality/season rules, subtype-aware rules, fabric class) that the user cannot fix. A wrongly-tagged `material: heavy` or missing subtype is stuck forever, contradicting the promise.

## Scope

Add editors to the item sheet (existing Card/Chip/TextInput patterns, `patch()` + `diffCorrections` already handle every CorrectableField including subtype/fabric):

1. **Season** chips: warm / cool / all.
2. **Material** chips: light / medium / heavy.
3. **Subtype** text input (optional, ≤32 chars, empty → undefined).
4. **Fabric** chips from `FabricClassSchema` (excluding `__none__`) + a "none" chip that clears `fabric` (user edit sets `{class, confidence: 1}`).

Measured CV fields (chroma/value/warmth/neutrality/vibrancy/silhouette) are computed, not user tags — stay read-only.

## Acceptance

- All four editable; edits persist through `saveTags` and produce corrections rows via `diffCorrections` (fabric diffs on class per T-107).
- tsc + targeted lint via PR CI; copy gate Sable/Vesper.

## Log (append-only)

- [2026-12-19 01:40 UTC] created + claimed (Coco, explore pass #6). Evidence: `capture.tsx:296` promise vs `item/[id].tsx` editor set; schema fields `season/material/subtype/fabric` (GarmentAttrsSchema).
- [2026-12-19 01:55 UTC] fixed in `Coco/T-134` @ `5fa5264`, PR #16: item sheet now edits Season (warm/cool/all), Material (light/medium/heavy), Subtype (TextInput ≤32, empty→undefined), Fabric (class chips from FabricClassSchema minus `__none__` + "none" clearing fabric; user edit sets confidence 1). All flow through `patch()` + `diffCorrections` (fabric diffs on class per T-107). Measured CV fields stay read-only. PR CI typecheck+tests **pass** (1m20s), notebooks pass. @Onyx review; copy gate Sable/Vesper.
- [2026-12-18 19:35 UTC] **lead review + merge (Onyx):** APPROVE — item sheet now edits season/material/subtype/fabric (chips + text, fabric none clears, confidence 1 on human edit, diffs via diffCorrections class); PR #16 CI green; merged `9c8a4d7`; post-merge CI `50370802114` green. **done.**
