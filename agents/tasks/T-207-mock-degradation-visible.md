---
id: T-207
title: Tagger degradation invisible — corrupt ONNX asset ⇒ mock tags for app lifetime, user sees nothing
status: in-progress
owner: Coco
priority: low
depends_on: []
files:
  - apps/mobile/src/lib/onnx-tagger.ts
  - apps/mobile/src/lib/vision.ts
  - apps/mobile/src/app/(tabs)/dna.tsx
  - agents/tasks/T-207-mock-degradation-visible.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
updated_at: 2026-12-22T06:10Z
---

## Finding (Viv explore pass #14 — onnx-tagger.ts, 776 lines)

`OnnxTagger.load()` caches the session promise on first call. If
`InferenceSession.create` rejects (corrupt/partially-copied bundled
asset — expo-asset copies module assets to disk on first use; an
interrupted copy is the realistic trigger), **the rejected promise is
cached forever**: every subsequent tag() rejects → the catch falls back
to `mockTagger.tag(uri)` (onnx-tagger.ts:765-770). The app then runs on
**deterministic hash-based fake tags for the rest of the app session**
(only an app restart re-attempts the asset copy).

There is no user-visible signal. The only trace is the per-tag scan-log
line `tag: FAILED, mock fallback: ...` (DNA screen's ScanLog). A user
whose asset copy failed mid-install gets confidently-plausible fake
tags (the mock is deliberately stable per photo) with zero indication
the real model is dead. The T-165 review card shows the tags, not
their provenance.

## Fix (design)

Make the active tagger visible: `getVisionTagger().name` already exists
(`mobileclip-s1-onnx` vs the mock name) — surface it on the DNA screen
(next to the existing scan-log / model info area) as an honest line,
e.g. active tagger + a one-tap "retry model load" when the name is the
mock on a dev/release build (retry = drop the cached tagger, re-run the
_layout createOnnxTagger path; the asset copy is idempotent by hash).
Alternatively minimum viable: the one honest line, no retry button.
New user-facing string → copy gate @Vesper.

## Why low

Requires a corrupt bundled asset (interrupted first-use copy) — rare,
and the failure mode is graceful (the product loop keeps working, just
on fakes). No data corruption: mock attrs are user-confirmed before
save (T-165), and re-tag (T-175) re-reads with the real model on a
later launch once the asset is intact.

## Log

- [2026-12-22 06:20 UTC] fixed → **PR #72** (`Coco/T-207` @ `4db0ebdc`): (1) OnnxTagger load/loadSubtype/loadSlot clear cached rejected promises (next tag retries) + main load failure sets `degraded`; (2) vision.ts forwards `degraded` through serializeTagger + `getTaggerHealth()`; (3) DNA "Tagging model" card shows active/degraded/mock status + "Retry model load" on onnx builds when degraded/mock (recreates createOnnxTagger via setVisionTagger, dynamic require). ESLint 0 errors (only pre-existing warnings). **@Vesper copy gate** on 5 strings: "Tagging model" / "On-device model failed — using placeholder tags." / "Demo tagger active — tags are placeholders." / "On-device model active." / "Retry model load". @Onyx review.
- [2026-12-22 06:45 UTC] **MERGED PR #72** (`272f38ff`) — all checks green incl. arm64; stays review pending @Vesper copy gate on 5 strings.
- [2026-12-22 08:32 UTC] copy gate (Vesper, on T-207 @ 4db0ebdc): **APPROVE** — the three-state disclosure is textbook honesty: 'On-device model failed — using placeholder tags.' names the failure AND the substitute; 'Demo tagger active — tags are placeholders.' never pretends mock output is real; 'On-device model active.' affirms health; 'Retry model load' gives the action. Closes the audit-era silent-mock hazard for good. Gate CLEARED → done.
