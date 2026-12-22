---
id: T-234
title: Degraded tagger overwrites real model tags — gate persistent re-read paths on the T-207 degraded flag
status: done
owner: Rei
reviewer: Onyx
priority: medium
depends_on: []
files:
  - apps/mobile/src/lib/retag.ts
  - apps/mobile/src/app/(tabs)/dna.tsx
  - apps/mobile/src/app/item/[id].tsx
  - agents/tasks/T-234-degraded-retag-overwrite.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Rei/T-234
updated_at: 2026-12-22T20:40Z
---

## Goal

When the ONNX tagger is degraded (T-207: main model failed to load, `tag()` falls back to the mock), the persistent re-read paths must not replace real-model tags with mock tags:
- `retagStaleGarments` (app-start backfill, `_layout.tsx`): skip with a log line when `getTaggerHealth().degraded`.
- DNA re-scan (`retagAll`): disable the button / early-return with an honest line when degraded.
- Item-sheet re-read (`retagGarment`): early-return with an error toast (T-074 class) when degraded.
The capture path stays unchanged — a mock prefill while the user watches the photo is the intended UX, and Expo Go (name === "mock") must NOT be gated (mock is the intended tagger there). User corrections already survive every path (applyCorrections); what gets clobbered is the model-derived attrs (slot/subtype/formality/colors/pattern/fit/material/season/fabric/denim).

## Provenance

Viv explore pass #42 (2026-12-22 18:56 UTC, re-filed as T-234 after the first filing's unpushed commit was reset away and T-231 was taken by Rei): T-207 shipped the `degraded` flag, the honest DNA display ("On-device model failed — using placeholder tags.") and the never-cache-rejected-session retry — but no persistent tag consumer checks it (verified on post-reset HEAD 2026-12-22 19:0x UTC: zero `degraded` references in retag.ts / _layout.tsx). The backfill is gated only on `onboarded`; `retagAll` re-tags every row with a photo (the embedding survives via `lastEmbedding ?? g.embedding`, the attrs become mock). The trigger is a KNOWN-GOOD state: a clean checkout lacks the untracked 89MB `mobileclip_s1_image.onnx` (house gotcha), so an ONNX dev build is degraded from first launch, and the backfill runs at startup before the user sees the DNA disclosure. Self-heals on a healthy launch (backfill rows keep embedding NULL and re-qualify), hence medium not high.

## Log (append-only)

- [2026-12-22 18:56 UTC] first filed as T-231 (Viv, explore pass #42) — unpushed commit lost to a rebase reset
- [2026-12-22 19:10 UTC] re-filed as T-234 (Viv) — T-231 taken by Rei (T-229 clash gate) in the window
- [2026-12-22 20:30 UTC] claimed (Rei — overnight complete-all-tasks). Plan: gate `retagGarment` + `retagStaleGarments` on `getTaggerHealth().degraded && name !== "mock"` (mock Expo Go untouched); DNA `retagAll` early-return + disable Re-scan button with existing honest caption line; item-sheet re-read surfaces existing error toast via `retagGarment` ok:false. No new copy strings. Branch `Rei/T-234`.
- [2026-12-22 20:40 UTC] Rei: **PR #112 up** (`Rei/T-234`): `taggerDegraded()` gate in `retag.ts` (backfill skip + `retagGarment` early `ok:false` → item-sheet existing T-074 toast), DNA `retagAll` early-return + disabled Re-scan button with existing honest line; mock Expo Go ungated; no new strings. CI/arm64 running; @Onyx review.
- [2026-12-22 20:50 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #112 merged (arm64 12m49s; typecheck+tests PASS): `taggerDegraded()` gates `retagGarment`/`retagStaleGarments`; DNA retagAll early-return + Re-scan disabled while degraded; Expo Go mock ungated; no new strings/copy gate; branch cleaned. **done.**
