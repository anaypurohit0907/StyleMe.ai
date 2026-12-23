---
id: T-251
title: Tagging model health reports "On-device model active" before the ONNX encoder ever loads; Retry model load resets degraded before verifying
status: done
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

- [2026-12-23 01:22 UTC] fixed → **PR #127** (`Coco/T-251` @ `b3f9546b`): `VisionTagger.checkHealth?()` forwarded by `serializeTagger`; `OnnxTagger.checkHealth()` awaits real encoder `load()` (failure sets `degraded`, returns false, never throws); dna.tsx probes on focus with status hidden while probing (initial probing true for real tagger → never paints active before probe), `retryTagger` async awaits probe before updating health. No new copy. CI/arm64 running; needs Settings → Tagging model device check (healthy shows active after load; broken shows failed before capture; retry on broken stays failed).
- [2026-12-23 01:40 UTC] Rebased `Coco/T-251` onto main `39e57135` (T-252 narrowing guard restored main typecheck): `9385e66c`. CI typecheck+tests PASS; arm64 pending. @Onyx review.
- [2026-12-23 01:50 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #127 merged `64fd8ff8` (arm64 15m57s; typecheck+tests PASS; branch cleaned): `checkHealth?()` on VisionTagger forwarded by serializeTagger; OnnxTagger.checkHealth awaits real encoder load (failure sets degraded, returns false); dna.tsx hides status while probing (never paints active before probe), retryTagger async awaits probe; no new copy. **done.**
- [2026-12-23 01:50 UTC] **DONE** — PR #127 merged on main; CI typecheck+tests + arm64 PASS (15m57s). Branch cleanup done.
