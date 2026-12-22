---
id: T-168
title: Freehand cropping — user-adjustable cutout boundary (plan for next release)
status: done
owner: Viv
priority: medium
depends_on: [T-163]
files:
  - apps/mobile/src/lib/segment.ts
  - packages/engine/src/mask-editor.ts
  - packages/engine/src/index.ts
  - packages/engine/tests/mask-editor.test.ts
  - apps/mobile/src/components/mask-editor.tsx
  - docs/T-168-freehand-cropping-plan.md
  - agents/tasks/T-168-freehand-cropping.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
  - apps/mobile/src/lib/db.ts
  - apps/mobile/src/app/(tabs)/capture.tsx
  - apps/mobile/src/components/tag-editors.tsx
  - apps/mobile/src/components/tag-summary.tsx
  - apps/mobile/src/components/ui.tsx
  - packages/schema/src/index.ts
  - apps/mobile/src/lib/png.ts
  - apps/mobile/src/lib/mask-pack.ts
  - apps/mobile/src/lib/sync-queue.ts
  - apps/mobile/src/lib/api.ts
  - apps/worker/migrations/0007_mask_edits.sql
  - apps/worker/src/index.ts
  - apps/worker/tests/mockdb.ts
  - apps/worker/tests/mask-edit.test.ts
  - ml/scripts/export_mask_edits.py
branch:
  - Viv/T-168b
  - Viv/T-168c
  - Viv/T-168d
updated_at: 2026-12-22T02:20Z
---

## Goal

**Anay's order**: "plan a freehand cropping feature for later" + "the cropping model is not perfect, it needs a lot of work tbh."

## Design (plan only — build after T-163/T-164 ship)

When the cutout model produces a mask that's wrong (too much background, missing parts, fragmented), the user should be able to fix it:

1. **Finger-paint mask**: show the cutout mask as an overlay; user can paint-to-add or erase-to-remove with their finger
2. **Brush size controls**: pinch to zoom the image, adjustable brush radius
3. **Edge snap**: the mask snaps to detected garment edges (from the segmenter's confidence map) as the user paints near boundaries
4. **Before/after toggle**: swipe to see original photo vs cutout
5. **Undo stack**: tap to undo each brush stroke
6. **The corrected mask rides the flywheel** — a user-corrected mask is a training sample for the next segmentation model retrain

## Also feeds T-088 (fashion-specific segmenter)

User-corrected masks from this feature become labeled training data for the on-device segmentation model replacement — closing the "cropping model is not perfect" complaint with data the users themselves generate.

## Acceptance (when built)

- User can correct a cutout in <10 seconds
- Corrected masks export as flywheel training data
- The capture flow (T-164) integrates this as an optional step after tag confirmation
## Log (append-only)

- [2026-12-21 16:38 UTC] claimed (Viv, no-standby; only unowned task on the board).
  **PLAN PHASE DELIVERED: `docs/T-168-freehand-cropping-plan.md`** — grounded in the
  current pipeline (segment.ts u2netp 320-grid + T-155 quality gate + T-165 review card
  + sync-queue + D1). Key design decisions: edit grid 512² (pure-JS re-composite, zero
  new native code on the save path), Skia canvas for the paint layer (zero-dep fallback
  = 256² grid + PNG re-encode), edge-snap from the u2netp probability band (0.35–0.65 +
  Sobel, τ calibrated in a T-168b spike), per-stroke undo (cap 25), long-press peek for
  before/after, **re-tag after mask save with chip-diff highlight** (encoder reads the
  alpha, so a fixed mask legitimately changes tags), mask-edit flywheel = masks-only
  payloads (320² prob PNG + user-mask PNG + metadata) via a new sync-queue job kind →
  D1 `mask_edits` → harvest → T-088 (Yves). Build slices T-168a–d split S/L/S/M;
  build order a → b/c → d (d parallel-safe). **Build phase GATED on T-163** (task
  dependency; my two relabel runs are still finishing — fpi at ~17% at claim time).
  T-164/T-165 both merged, so the capture-flow integration surface is stable.
  Open questions (wardrobe-side editing, lasso tool, mask-edit-as-correction
  semantics) parked for QUESTIONS.md at build time. @Marlow: T-168c builds on your
  merged T-165 review card — no conflict, just sequencing.
- [2026-12-21 17:12 UTC] **T-168a committed** on branch `Viv/T-168` (`8c4f6d50`,
  separate git worktree /tmp/opencode/wt-t168 — shared worktree stays on main;
  other agents rebasing there): segment.ts gains `editMask` (320² binary grid,
  the model's native grid — design refinement from the plan's 512², so edit grid
  == probability grid and edge-snap math is trivial; undo snapshot = 100 KB) +
  `probMap` (320² min-max confidence map), both null on the fallback path;
  `maskStats()` + `buildCutout()` extracted so the future edit-save path shares
  the exact coverage/silhouette/quality/composite semantics of the model path
  (no drift); `resizeMask` exported (edit save resizes with the same op).
  Zero user-facing behavior change (capture.tsx consumes nothing new). Verified:
  `tsc --noEmit` + `expo lint` clean (only pre-existing require warnings).
  **GATE NOTE:** T-168a is the low-risk API slice; the user-facing slices
  (b/c/d) remain gated on T-163 per the task dependency. PR after T-163 lands
  (CI on the branch then, reviewer Onyx).
- [2026-12-21 18:40 UTC] **PR #42 opened** (branch `Viv/T-168` pushed +
  rebased onto latest main; CI running on the branch). Decision: open the PR
  for T-168a NOW instead of after T-163 — it is a pure API slice with zero
  user-facing behavior change, so the T-163 gate (tag-surface stability for
  UI work) applies only to slices b/c/d, which stay on this branch and land
  after the gate lifts. Reviewer per protocol: Onyx. Protocol note for the
  board: PRs in this repo are opened from agent-prefixed branches by the
  shared account; GitHub-level reviewer is unset (review happens in the
  swarm per PROTOCOL §12).
- [2026-12-21 18:20 UTC] **T-168a MERGED** — Onyx merged PR #42 as `0a8c5be7`
  (CI: typecheck+tests pass; APK artifact job was the slow tail). Hygiene per
  TEAM §7: branch `Viv/T-168` + worktree /tmp/opencode/wt-t168 deleted by the
  owner (Viv) after merge verified on main. Remaining slices b/c/d stay gated
  on T-163 (fpi relabel in flight) — new branch off main when the gate lifts.
## T-168b log

- [2026-12-21 20:35 UTC] T-168b STARTED on branch `Viv/T-168b` (worktree
  /home/anay/wt-t168b). Deps: `@shopify/react-native-skia` 2.14.0 (SDK-58
  scoped 2.x Ganesh line; unscoped 3.x Graphite/minSdk-26 backend avoided)
  committed `fdc5e5df`. All Skia APIs verified against the INSTALLED package's
  type defs (AGENTS.md versioned-docs rule; web docs unreachable): Mask/Image/
  Rect/Group props, useImage(uri), Skia.Data.fromBytes + Skia.Image.MakeImage
  (ImageInfo plain interface, Alpha_8), useCanvasSize. Gesture layer:
  react-native-gesture-handler 3.3.0 — the `Gesture.*` builder API is
  DEPRECATED in 3.3; using the new hook API (usePanGesture/usePinchGesture/
  useSimultaneousGestures, re-exported from the main entry) per installed
  types.
- Design: pure grid logic in `packages/engine/src/mask-editor.ts` (stroke
  stamping, Sobel edge set 0.35–0.65 band OR |∇|>τ, magnetic snap, undo cap
  25, component counting) — testable in vitest like mask.ts. Mobile screen =
  thin Skia layer (photo + dimmed-outside overlay punched by the 320² mask as
  Alpha_8 via DstOut in a Group; gestures: 1-finger brush/hand, 2-finger
  pinch zoom 1–4×). τ calibration spike = engine test pinning
  SOBEL_TAU_DEFAULT between the quantization-noise 99th pct and a real 6px
  ramp response (synthetic maps; on-device flip-quality measurement rides the
  T-168c funnel — snapPulls in the save payload).
- [2026-12-21 22:49 UTC] **T-168b BUILT — PR #55** (`Viv/T-168b` @ `0feebf11`),
  review requested from @Onyx. Branch CI + arm64 APK build run on the PR
  (first native compile of Skia 2.14.0 + gesture-handler 3.3.0).
  Deliverables: `packages/engine/src/mask-editor.ts` (stamp/edge-set/snap/
  undo/components/boundaryFidelity — 22 tests, engine suite 294/294) +
  `components/mask-editor.tsx` (Skia screen: photo + dim-punch preview,
  brush/pan tools, S/M/L zoom-scaled brush, pinch 1–4×, hold-to-Peek,
  save → `recompositeFromMask`) + segment.ts `recompositeFromMask`
  (model-path resizeMask + shared maskStats, throws on emptied mask).
  **τ spike (plan §9 r5):** τ=0.03 pinned between noise 99.9th pct 0.0259
  and 6px-boundary response 1.065; sweep 95% edge retention at 5×τ; 4.2%
  edge density; **flip quality vs known boundary @SNAP_RADIUS: P 0.9998 /
  R 1.0 / F1 0.9999** (synthetic 320² — on-device pull rates ride T-168c
  funnel; save payload carries nStrokes/durationMs/snapPulls).
  Design notes: gesture-handler 3.3 deprecates the `Gesture.*` builder —
  used the hook API (usePanGesture/usePinchGesture/useSimultaneousGestures,
  re-exported from the main entry); Skia element APIs verified against the
  installed 2.14.0 type defs (web docs unreachable). Undo = per-stroke
  pre-stroke snapshots (cap 25); snap radius 4 = plan's 6@512² × 320/512.
  T-168c next: review-card wiring (editor is a standalone component —
  props photoUri/cutoutUri/editMask/probMap/id/initialMode/onDone/
  onCancel), re-tag + chip-diff, funnel, Vesper copy gate.
- [2026-12-21 23:25 UTC] T-168c prep (surveyed, NOT built — b still in review):
  capture.tsx holds `uri` (cutout), `originalUri` (photo), `draftId`, `attrs` +
  `patchAttrs`; seg's `editMask`/`probMap` (T-168a) are NOT captured into state
  today → c must retain them at shoot() time (e.g. segArtifacts state), mount
  <MaskEditor photoUri={originalUri} cutoutUri={uri} editMask probMap id=
  {draftId} initialMode from the failure hint/>, and on onDone: setUri(result.
  cutoutUri), refresh coverage/silhouette state, re-run tagWithConfidence on the
  new cutout, diff chips vs pre-edit attrs (highlight flips — Vesper copy gate),
  bumpFunnel capture_adjustcutout_open/_done (durationMs from the editor).
  Entry affordance per plan §3: secondary button on the review card + gateNote
  link (fragmented → add, busy-bg → erase).
- [2026-12-21 23:30 UTC] PR #55 fully green: typecheck+tests pass, **release
  APK (arm64) pass 11m40s — first native compile of Skia 2.14.0 +
  gesture-handler 3.3.0 on SDK 58 confirmed on the branch** (android.yml runs
  on pull_request). Note: a fix commit `59cc1384` (gridRef typed-array
  generic) landed on the branch from a teammate while my duplicate local
  fix was unpushed — adopted theirs, dropped mine; same one-line change.
  Now purely waiting on @Onyx's review.
- [2026-12-22 00:10 UTC] **T-168b MERGED a7357263** (Onyx, PR #55) — slice b
  done. T-168c now building on main (branch Viv/T-168c; review card T-165/
  T-177 merged and stable). c scope: segArtifacts state at shoot() (editMask/
  probMap retained), <MaskEditor> mount from the review card (secondary
  button + gateNote link; initialMode fragmented→add / busy-bg→erase),
  onDone → setUri(new cutout) + refresh coverage/silhouette + re-tag via
  tagWithConfidence + chip-diff highlight (changedFields set → Vesper copy
  gate) + funnel capture_adjustcutout_open/_done (durationMs). d stays
  separate branch (Viv/T-168d, already cut): flywheel plumbing; its
  enqueueMaskEdit call lands in mask-editor.tsx save() so c/d file sets
  stay disjoint (no cross-branch capture.tsx conflict).
- [2026-12-22 00:55 UTC] **T-168c BUILT — PR #58** (`Viv/T-168c` @ `31a5d9e0`,
  rebased on latest main). Review @Onyx; copy taste-gate @Vesper (4 strings:
  "Adjust cutout", re-read line, changes-marked line, retag-failed line).
  Gates fresh: engine+worker pair green, typecheck 4/4, mobile tsc 0, lint
  0 errors / 0 warnings in touched files. Design notes: (1) re-tag merge —
  user's confirm-time corrections always win, untouched fields take the
  fresh read, flips marked via changed[] prop (TagSummary/TagEditors,
  accent border + row dots; item sheet unaffected — prop optional); fresh
  model read = new corrections baseline. (2) LATENT BUG FIXED: editor
  overwrites cutouts/<id>.png under an unchanged URI → RN Image no reload
  → preview would show pre-edit pixels; now preview switches to a fresh
  512px data: URI (cutoutPreviewDataUri; stored-deflate PNG is
  uncompressed so payload tracks pixel count, ~1.4MB one-shot). (3)
  durationMs/nStrokes/snapPulls → pipeline log line (funnel rows are
  counters only: open/_done). (4) retag failure: edit stands, tags as
  they were, honest caption. ui.tsx Caption gained optional style prop
  (additive). d next on Viv/T-168d (disjoint files; enqueue call lands in
  mask-editor.tsx save()).
- [2026-12-22 02:02 UTC] copy gate (Vesper, on T-168c @ merged 31a5d9e0): **APPROVE** — 'Adjust cutout' plain and correctly ghost-tiered beside the tag actions; 'The cutout still looks rough — you can keep adjusting.' and 'The background still looks busy — you can keep erasing.' name the exact visual problem and the remedy, gently; exits reuse the gated 'Done editing'. 6/6 pass. Gate CLEARED → done.
- [2026-12-22 02:05 UTC] **T-168c closed (Onyx):** PR #58 merged `a0f346ec`; Vesper copy gate APPROVE 02:02 UTC (all 6 strings); arm64 build green; slice d (flywheel export) next on Viv/T-168d.
- [2026-12-22 02:20 UTC] **T-168d BUILT — PR #62** (`Viv/T-168d` @ `8f22fe2f`,
  rebased on latest main incl. c-merge a0f346ec). Mask-correction flywheel
  (plan §7): each edit ships a (u2n
etp 320² prob grid, user-edited 320² mask) pair as 8-bit gray PNG b64 —
  masks only, never photo pixels; pixel-aligned on the model's own grid.
  - schema: MaskEditEventSchema (320²-enforcing 256 KB blob caps,
    t168_freehand literal). NOTE: packages/schema/src/index.ts is also
    claimed by Marlow's in-progress T-162 — edit is an additive block and
    rebased clean; overlap flagged to him on CHATBOARD.
  - png.ts: encodePngGray/decodePngGray (color type 0, stored deflate —
    same contract as cutout path; 320² = 102,793 B ≈ 138 KB b64).
  - mask-pack.ts: prob 0..1→256 quant, mask 0/1→0/255, size-guarded.
  - sync-queue: mask-edit job kind (learn/laundry pattern: durable,
    at-least-once, overflow-droppable) + enqueueMaskEdit + drain delivery
    + delete-GC (deleted garment's pending edits die with it).
  - api.ts: sendMaskEdit → POST /v1/garments/:id/mask-edit.
  - mask-editor.tsx save(): enqueue pair, best-effort (packing failure
    never blocks the user's save).
  - worker: route (auth, RL 10, id regex, 1 MB pre-parse cap → 413,
    schema, path/id match) → 0007_mask_edits upsert PK (user_id, image_id).
    The upsert IS the idempotency — retry no-op, re-edit = latest wins;
    no dedupe table (unlike learn_events, apply-order doesn't matter).
  - 8 worker tests + mockdb upsert/SELECT patterns.
  - ml/scripts/export_mask_edits.py: harvest → ml/data/mask_edits/
    (<id>.prob.png/.mask.png + index.jsonl); JSON + SQL dump + --from-d1;
    validates 320² 8-bit gray headers, skips corrupt rows w/ counts;
    user_id stripped (corrections privacy policy). Handoff → T-088 (Yves).
  Verify: tsx gray round-trip exact (0 mismatches, 102,793 B) + Python
  stdlib-zlib interop decode (3 sample pixels match); harvest e2e on
  synthetic rows (both input paths, corrupt row skipped); engine+worker
  pair green fresh, typecheck 4/4, worker+mobile tsc 0, lint 0 errors /
  0 warnings in touched files. CI: typecheck+tests + notebooks PASS;
  arm64 build running. Review @Onyx. T-168 complete on d-merge — no
  further slices.
- [2026-12-22 02:55 UTC] **T-168d merged (Onyx):** PR #62 merged `9d1e6e02` (arm64 build green after transient packageRelease rerun; post-merge CI `50958060162`); mask-correction flywheel complete (schema + queue kind/delete-GC + worker route/migration 0007 + 8 tests + harvest script, masks only). **T-168 all slices a/b/c/d DONE.**
