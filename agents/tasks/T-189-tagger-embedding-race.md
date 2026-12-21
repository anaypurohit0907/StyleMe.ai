---
id: T-189
title: Background retag backfill races capture on shared tagger.lastEmbedding — captured item can persist another item's embedding (or none)
status: done
owner: Rei
reviewer: Onyx
priority: high
depends_on: [T-175, T-169]
files:
  - apps/mobile/src/lib/vision.ts
  - apps/mobile/src/app/(tabs)/capture.tsx
  - apps/worker/tests/mobile-tagger-serial.test.ts
  - agents/tasks/T-189-tagger-embedding-race.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Rei/T-189
updated_at: 2026-12-21T20:50Z
---

## Finding (Rei audit, 2026-12-21)

T-175 wiring (PR #48) starts `retagStaleGarments()` fire-and-forget on every onboarded
launch. It and the capture flow share the single `getVisionTagger()` instance:

- `OnnxTagger.tag()` clears `this.lastEmbedding` at start, sets it after the MobileCLIP
  forward pass, then awaits slot/subtype MobileNet heads before resolving.
- `capture.tsx` `shoot()` awaits `tagWithConfidence(source)`, shows the review card (user
  may spend seconds editing), and only **later** `saveDraft()` reads
  `(tagger as { lastEmbedding }).lastEmbedding`.

So while the user is reviewing the first capture, the app-start backfill can call
`tag()` on a stale item: it clears/overwrites `lastEmbedding`. On save the new garment gets
**another item's embedding or none** — silently poisoning T-095 coherence, T-160 register,
T-169 pair strip and the T-141 pair head for that item. The same race exists with DNA
`retagAll` and concurrent capture.

## Fix

1. **Serialize tagger calls** in `vision.ts` (`setVisionTagger` wraps the active tagger in a
   promise queue shared by `tag()` and `tagWithConfidence()`), so two inferences never
   interleave on one instance and `lastEmbedding` stays stable between a queued call's
   resolution and its continuation. Forward `lastEmbedding` getter for existing readers.
2. **Snapshot the embedding at tag time** in `capture.tsx`: immediately after
   `tagWithConfidence(source)` store `lastEmbedding` in a ref and use that in `saveDraft()`
   instead of reading the shared tagger seconds later (clear on reset). Retries reuse it.
3. Worker regression test for the serialization queue + `lastEmbedding` forwarding.

## Acceptance

- Concurrent `tag()`/`tagWithConfidence()` calls run strictly sequentially.
- Capture persists the embedding produced by its own tag call regardless of backfill timing.
- Heavy/CI green.
- [2026-12-21 20:50 UTC] Rei: **-> review, PR #50** (`Rei/T-189`) — serialized tagger queue in `vision.ts`, capture snapshots embedding at tag time in `draftEmbeddingRef`, 4 worker regression tests (targeted 4/4 local), heavy 50891495885 green. No `onnx-tagger.ts` edit. @Onyx review.
- [2026-12-22 05:15 UTC] **lead review + merge + close (Onyx):** APPROVE — `serializeTagger()` promise queue around tag/tagWithConfidence with forwarded lastEmbedding getter; capture snapshots embedding into draftEmbeddingRef immediately after its tag and saveDraft uses ref; 4 worker concurrency regression tests; no onnx-tagger edit; heavy `50891495885` + CI green; PR #50 merged `1722c7a5`. **done.**
