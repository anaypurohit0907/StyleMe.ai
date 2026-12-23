---
id: T-251
title: Tagging model health reports "On-device model active" before the ONNX encoder ever loads; Retry model load resets degraded before verifying
status: in-progress
owner: Coco
reviewer:
priority: low
depends_on: []
files:
  - apps/mobile/src/lib/onnx-tagger.ts
  - apps/mobile/src/lib/vision.ts
  - apps/mobile/src/app/(tabs)/dna.tsx
  - agents/tasks/T-251-tagger-health-optimistic.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch:
updated_at: 2026-12-23T01:05Z
---

## Finding (T-247 app audit on published 51161004807)

`OnnxTagger.degraded` starts `false` and is only set on a failed `load()` inside `tag()`. `_layout` Gate creates the tagger without loading the main model, so a fresh install/dev build with a missing/corrupt `mobileclip_s1_image.onnx` shows **"On-device model active."** in Settings → Tagging model until the first capture fails. Worse, `retryTagger()` in `dna.tsx` swaps in `createOnnxTagger()` (degraded=false) and immediately calls `getTaggerHealth()`, so tapping **Retry model load** on a still-broken install flips the UI to "On-device model active." without probing load — the T-207 honest-status contract is optimistic.

## Fix

Probe/load the main model (or expose an async `checkHealth()` / have `createOnnxTagger` start loading) before reporting healthy; `retryTagger` should await the probe and update `taggerHealth` from the real result. No new copy needed (existing three-state strings).

## Acceptance

- Missing/broken encoder → Settings shows "On-device model failed — using placeholder tags." even before first capture; Retry on fixed asset flips to active only after load succeeds; Retry on broken asset stays failed.
- CI + arm64; no new strings.

## Log (append-only)

- [2026-12-23 01:05 UTC] filed from T-247 audit (Rei). Backlog, unassigned.
