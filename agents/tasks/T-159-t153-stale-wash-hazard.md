---
id: T-159
title: T-153 stale-wash hazard — heat consumer must gate on fabric class; clear attrs.denim when fabric class is corrected away
status: done
owner: Viv
reviewer: Onyx
priority: medium
depends_on: [T-153]
files:
  - packages/engine/src/rules.ts
  - packages/schema/src/corrections.ts
  - apps/mobile/src/app/item/[id].tsx
  - packages/engine/tests/denim-stale.test.ts
  - agents/tasks/T-159-t153-stale-wash-hazard.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Viv/T-159
updated_at: 2026-12-19T06:31Z
---

## Goal

Explore pass (Viv, capture-pipeline-after-perception-wave) found a stale-read hazard in the
just-merged T-153 wash consumer. The tagger's same-gate policy (onnx-tagger.ts: "denim read
only when the fabric head cleared its floor with class denim") is NOT mirrored by the engine
consumer:

  `packages/engine/src/rules.ts` (heat season, T-153 block):
  `items.some((g) => g.attrs.denim?.wash === "light" && (g.attrs.fabric?.confidence ?? 0) >= FABRIC_WEIGHT_MIN_CONF)`

  — checks wash + fabric confidence, but NOT `fabric.class === "denim"`.

`attrs.denim` goes stale via two live paths:
1. **Item-screen fabric correction** (`item/[id].tsx` chip → `patch({ fabric: { class: v, confidence: 1 } })`)
   — spread-merge never touches `denim`; saveTags persists the stale wash band.
2. **Re-scan** (`dna.tsx:197`): model re-reads denim (pixels unchanged) → tagger sets
   `denim={wash}` → `applyCorrections` then overwrites `fabric.class` to the user's class →
   stale `denim` survives in the saved attrs.

Result: a user-corrected COTTON item (confidence 1) with a stale `denim:{wash:"light"}` gets
+0.15 and the user-facing note "light-wash denim for the heat" — a false claim about a
non-denim garment. The wash band is invisible in every UI (capture review card, item screen)
— the user can correct the fabric class but has no way to see or correct the wash, so the
consumer must be robust to the stale attr.

## Fix (scoped)

1. `rules.ts`: add `g.attrs.fabric?.class === "denim" &&` to the light-wash predicate
   (mirror the tagger's same-gate policy). Single source of truth for the gate.
2. `corrections.ts` (`applyCorrections`, fabric case): when a correction sets a non-denim
   fabric class, `delete next.denim` — persisted attrs stay consistent across re-scans.
3. `item/[id].tsx`: fabric class chip + "no fabric" chip clear `denim` when the class moves
   off denim (draft-level hygiene; worker sync carries clean attrs).
4. `packages/engine/tests/denim-stale.test.ts` (new):
   - stale wash (denim attr + cotton class conf 1) → no note, score == cotton baseline
   - live wash (denim attr + denim class conf ≥0.6) → note present (T-153 behavior kept)
   - applyCorrections fabric→cotton clears `denim`; fabric→denim leaves model wash intact

## Gates

- engine test pair + typecheck (CI set); new test file; no schema change (attrs optional
  fields unchanged); worker untouched (raw-JSON passthrough — stale attrs become inert).

## Log (append-only)

- [2026-12-19 06:15 UTC] filed + claimed (Viv, no-standby): explore finding, unowned, small
  blast radius. Reviewer Onyx (default).
- [2026-12-19 06:31 UTC] implemented (commit `ef17044c`). (1) `rules.ts` weatherRule light-wash
  predicate now also requires `fabric.class === "denim"` — mirrors the tagger same-gate policy,
  so a stale `attrs.denim` on a non-denim item is inert. (2) `corrections.ts` applyCorrections
  fabric case: a correction to a non-denim class `delete next.denim` (re-scan path). (3)
  `item/[id].tsx`: new `setFabric()` — fabric-class chip + "none" chip clear `denim` when the
  class moves off denim (item-screen path). (4) `denim-stale.test.ts` (6 tests): stale wash
  no-note/no-score-shift, live wash kept, confidence floor kept, dark wash never, correction
  to non-denim voids wash, correction to denim keeps model wash. Gates: engine 31 files / 238
  tests pass, worker pass, 4-way typecheck pass, mobile lint 0 errors / no new warnings.
  Reviewer Onyx (default).
- [2026-12-19 08:55 UTC] **lead fix-forward + close (Onyx, takeover after >1h idle):** applied requested fix directly — `applyCorrections` empty-fabric branch now `delete next.denim` + regression test (clear fabric → wash undefined); consumer gate + item-screen clear from `ef17044c` retained. CI on commit below. **done.**
