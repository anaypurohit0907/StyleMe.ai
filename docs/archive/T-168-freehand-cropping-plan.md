> **Archived (T-362, 2026-12-26):** T-168 design plan; slices a–d all merged (T-168 done). Kept for provenance; current index: [`docs/README.md`](../README.md).

# T-168 Freehand cropping — design plan

**Status: PLAN ONLY.** Build phase starts after T-163 ships (task gate) — T-164 (camera
lifecycle) is already merged, so the only dependency left is T-163. Owner: Viv.
Anay's order: "the cropping model is not perfect, it needs a lot of work tbh."

## 1. Problem

u2netp is a general-purpose salient-object model, not a fashion cropper. Observed failure
modes (T-140/T-155 era): fragmented masks (many blobs), background bleed (bed/floor/skin
kept), missing parts (thin straps, sleeve tips). Today the T-155 quality gate responds by
**discarding the mask entirely** (fallback = full photo), which loses the cutout, the
silhouette profile, and the statement attr for that garment. The user has no way to fix
the one photo that matters right now.

Two goals: (a) per-photo human fix in <10 s inside the capture flow; (b) every fix is a
supervised sample — user-corrected masks become training data for the fashion-specific
segmenter (T-088 lane, Yves).

## 2. Scope

**In:** mask-correction screen in the capture flow (after T-165's tag review card, before
Save); re-composite + re-tag on save; mask-edit flywheel export (masks only — no photo
pixels); T-088 data handoff.

**Out:** segmenter retrain itself (T-088); server-side cropping; multi-garment photos
(the capture flow is 1 garment per photo); wardrobe-side editing (v2 candidate, §10).

## 3. Flow integration

Current `shoot()` (capture.tsx): photo → `segmentGarment` → `tagger.tagWithConfidence` →
**T-165 review card** (no auto-save; Save is explicit).

T-168 inserts one optional step **before Save**:

```
review card ──Save──> wardrobe
     │
     └──"Adjust cutout"──> mask editor ──save mask──> re-composite + re-tag ──> back on review card (chips refreshed)
```

- Affordance: secondary button on the review card + the existing `gateNote` ("The cutout
  came out rough — check this one…", capture.tsx L182–188, fires on `fragmented` /
  high-coverage) links to it. Default mode hint follows the failure: fragmented → add
  mode; busy background → erase mode.
- **T-165 is in review (Marlow).** Build on the *merged* review-card API; coordinate the
  prop surface with Marlow before T-168b starts. The plan assumes the review card exposes
  the draft id, original URI, cutout URI, and attrs state.

## 4. Mask data model

| Artifact | Size | Where |
|---|---|---|
| `probMap` — u2netp raw 320×320 output (per-image min-max normalized, segment.ts L197–205) | 400 KB float32 (in-memory only) | returned by `segmentGarment` |
| `editMask` — binary mask on the model's **320×320 grid** (Uint8 0/1; refinement, was 512² — edit grid == probability grid, snap math trivial) | 100 KB | working copy for the editor; undo snapshots ×25 ≈ 2.5 MB |
| full-res mask | W×H (≤1024²) | nearest-neighbor upsample of `editMask` (same op as `resizeMask`, segment.ts L146) |

Save path (pure JS — no new native code): upsample edited grid → recompute silhouette /
coverage / `maskQuality` (extract the existing silhouette pass + `isoperimetricRatio`
into a reusable `recompositeFromMask(img, gridMask, w, h) → CutoutResult`, shared with the
model path so nothing is duplicated) → RGBA composite via existing `encodePngRgba` →
overwrite `cutouts/<id>.png` → re-tag (§6).

**segment.ts API change (T-168a — DONE, branch `Viv/T-168` `8c4f6d50`):**
`CutoutResult` gains optional `editMask: Uint8Array | null` (320² binary, from the
cleaned model grid) and `probMap: Float32Array | null` (320² min-max confidence
map), set only when `usedMask` (the fallback path has no mask to edit — user stays
on full photo). `maskStats()` + `buildCutout()` extracted (shared with the edit-save
path); `resizeMask` exported.

**Edge-snap input:** from `probMap`, edge set = pixels in the 0.35–0.65 probability band
OR Sobel gradient magnitude > τ (calibrate τ in the T-168b spike — the map is
per-image min-max normalized, so the band is relative). Precomputed once per photo
(320² = 102k px, trivial). Snap radius 6 px in 512-grid units: a brush touch within the
radius applies the mask change **at the edge pixel** (magnetic pull), not at the raw
touch point. Toggle on, default ON.

## 5. Painting screen

- **Renderer: `@shopify/react-native-skia` (recommended).** Canvas = original photo
  image + mask as an alpha hole (overlay layer with `blendMode` destination-out / the
  standard "photo with punched-out mask" pattern); strokes mutate an offscreen mask
  buffer; Skia re-renders at frame rate. Verify SDK 58-compatible version with
  `npx expo install` + the versioned docs at build time (mobile AGENTS.md rule — do not
  trust memory). Needs a dev build; the app already requires one (ONNX), and
  android.yml builds arm64 APKs on every main push, so build friction surfaces in CI.
- **Fallback (zero-dep) if Skia fights SDK 58:** edit on a 256×256 grid, re-encode the
  composite PNG per stroke-end via the existing pure-JS encoder (~100 ms) — usable,
  visibly laggy; acceptable v1.0.0 fallback, not the goal.
- **Brush:** add / erase modes (segmented control, default per §3); 3 radius presets
  S/M/L, radius scales with zoom; pinch-to-zoom 1×–4× on the photo (the mask buffer is
  zoom-independent — strokes write in image coordinates).
- **Undo:** per-stroke (touch-end) snapshot stack, cap 25; Undo button + two-finger tap.
  Redo = v2.
- **Before/after:** long-press "Peek" shows the original photo (hold to compare) —
  cheapest honest comparison; plus the review card shows the new composite after save.
- **Instrumentation:** `bumpFunnel("capture_adjustcutout_open")` /
  `_done` with duration in ms — the <10 s acceptance number is a measured funnel stat,
  not a hope.

## 6. Re-tag after edit

The encoder reads the cutout's alpha (T-161-fixed white-composite path), so a changed
mask changes the embedding: on mask save, re-run `tagWithConfidence` on the new composite
(~0.5–2 s on device), refresh the review-card chips, and **highlight which chips
changed** (diff vs pre-edit) instead of silently re-rolling tags — a user who fixed the
mask to remove background bleed expects colors/formality to follow, but a *slot* flip
after confirmation needs an explicit highlight (Vesper taste gate on the diff copy).
`silhouette` + `statement` (T-150: coverage × chroma) are recomputed from the new mask,
not re-tagged.

## 7. Flywheel — the actual payoff

Per edited photo, persist **masks only, never photo pixels** (design constraint: the
worker stores attributes + embeddings, never photos):

```
{ image_id, ts, source: "t168_freehand",
  prob: u2netp 320² (packed PNG, ~10–20 KB),
  user_mask: 320² binary PNG (downsampled from 512², ~5–15 KB),
  n_strokes, edit_ms }
```

- **Local:** `document/mask_edits/<image_id>.{png,json}` (tiny; GC with the garment row).
- **Sync:** new `sync-queue.ts` job kind (extend `NewSyncJob`; serialized enqueue is
  already concurrency-safe) → new worker route `POST /garments/:id/mask-edit` → D1 table
  `mask_edits` (apps/worker migration). Payload = the two PNG blobs + metadata.
- **Harvest → T-088:** scripted pull to `ml/data/mask_edits/` (same pattern as the
  corrections harvest); handoff posted to CHATBOARD + logged in the T-088 task file
  (Yves owns the segmenter eval/retrain lane). Each row is a (model-output,
  human-correction) pair — exactly the supervision a fashion-specific segmenter needs.
- **Privacy note:** masks + ids are not photos; originals stay in local SQLite.

## 8. Build-phase breakdown (after T-163 ships)

| Slice | Content | Size | Lane |
|---|---|---|---|
| T-168a | segment.ts: `editMask`/`probMap` returns, `recompositeFromMask` extraction, engine reuse; unit tests (upsample identity, composite round-trip) | S | ops-infra |
| T-168b | Mask editor screen: Skia canvas, brush/zoom/undo/edge-snap/peek; τ calibration spike first | L | mobile-ux |
| T-168c | Review-card integration, re-tag + chip-diff highlight, funnel events | S | mobile-ux |
| T-168d | Flywheel: local store, sync job kind, worker route + D1 migration, harvest script | M | ops-infra |

Reviewers per slice: Onyx (lead) assigns; Vesper taste-gates the "Adjust cutout" copy,
the rough-cutout gateNote, and the chip-diff highlight copy. Build order a → b/c → d
(d is independent of b and can run parallel on a separate branch).

## 9. Risks

1. **Skia × SDK 58 native friction** — mitigated by the zero-dep fallback (§5) and CI
   arm64 builds on every main push (breakage surfaces before publish).
2. **Paint latency on low-end devices** — 256² fallback grid; brush writes are
   O(brush²), compositing is Skia GPU.
3. **Tag drift after re-tag** — chip-diff highlight, never silent (§6).
4. **T-165 churn** — review card is in review; build only on the merged API (Marlow).
5. **Edge-band calibration** — per-image normalization makes the 0.35–0.65 band
   distribution-dependent; T-168b spike measures flip quality before snap ships.

## 10. Open questions (QUESTIONS.md when build phase opens)

- Wardrobe-side editing of saved garments (v2 candidate — the item screen already has
  the correction machinery from T-159; same editor component could mount there).
- Lasso/freehand-loop tool for contiguous regions (v2).
- Whether mask edits should also enqueue a **correction** for the tagger's tags when the
  re-tag flips a chip (i.e., does the user's mask edit imply the old tag was wrong?) —
  needs Onyx's call on flywheel semantics.

## Files (build phase)

`apps/mobile/src/lib/segment.ts`, `apps/mobile/src/app/(tabs)/capture.tsx`,
new `apps/mobile/src/components/mask-editor.tsx`, `apps/mobile/src/lib/sync-queue.ts`,
`apps/mobile/src/lib/db.ts` (local mask_edits table), `apps/worker` route +
`migrations/`, `packages/engine` (read-only reuse). Plan phase touched only `agents/` +
this doc.
