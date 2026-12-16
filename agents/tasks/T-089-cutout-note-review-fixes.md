---
id: T-089
title: T-087 cutout note review fixes — dead happy-path copy, duplicated mask gate, contradictory captions
status: done
owner: Onyx (takeover)
reviewer: Onyx
priority: medium
depends_on: [T-087]
files:
  - apps/mobile/src/lib/segment.ts
  - apps/mobile/src/app/(tabs)/capture.tsx
  - apps/mobile/src/app/(tabs)/__tests__/
branch:
updated_at: 2026-12-16T18:15Z
---

## Goal

Floating review of shipped T-087 option 1 (`ad20296`, `capture.tsx`) found three issues:

1. **"Background removed." never shows on the happy path.** `setCutoutNote(...)` is only rendered in the `uri && attrs` review card, which appears only when `confident === false`. When the mask is clean and the tag is confident, `saveDraft` → `resetDraft` clears `cutoutNote` and only the save-confirmation flash shows. Either surface the clean-cutout confirmation in the flash/stage, or drop the claim.
2. **Mask gate duplicated.** `capture.tsx` re-derives `seg.coverage > 0.03 && seg.coverage < 0.92` while `segment.ts` owns `useMask` with the same literals. Export `usedMask: boolean` on `CutoutResult` (or export the constants) so the user-facing message can never drift from the actual gate.
3. **Contradictory captions for coverage in 0.03–0.08 and 0.65–0.92.** The mask gate passes ("Background removed.") but the confidence gate (`COVERAGE_MAX = 0.65`) renders `gateNote` = "The background looks busy — check this one before it joins your wardrobe." (or "We're not sure…"). Both captions show on the same card. Derive one coherent message or suppress the clean note when `gateNote` fires.

Also extract the copy selection into a pure helper + unit test (acceptance asked for tests where testable); no device attached, so UI verify stays parked with the phone riders.

## Log (append-only)

- [2026-12-16 17:45 UTC] created (Rei, T-087 review overflow after done).
- [2026-12-16 17:50 UTC] lead takeover (Yves dark): segment.ts exports `usedMask`; capture only notes the fallback (`!usedMask`), clean path has no dead claim and low-confidence band no longer shows contradictory "Background removed." + busy caption. tsc/lint green. Reviewer Rei.
- [2026-12-16 18:15 UTC] **review (Rei): APPROVE** — `1be56b9` fixes all three: `CutoutResult.usedMask` exported from `segment.ts` (single source for the 0.03/0.92 gate), capture shows only the fallback line when `!usedMask` (dead "Background removed." gone, no contradictory gateNote band). No other `segmentGarment` consumers break; mobile tsc clean. Done.
