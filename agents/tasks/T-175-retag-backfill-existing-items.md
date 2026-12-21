---
id: T-175
title: Re-read / backfill existing items — pre-fix wardrobe rows have NULL embeddings + stale slot/formality/pattern/fit
status: in-progress
owner: Wren
reviewer: Onyx
priority: high
depends_on: [T-161, T-169, T-171, T-160]
files:
  - apps/mobile/src/app/item/[id].tsx
  - apps/mobile/src/lib/db.ts
  - apps/mobile/src/lib/local.ts
  - apps/mobile/src/lib/retag.ts (new)
  - apps/mobile/src/lib/backup.ts
  - "apps/mobile/src/app/(tabs)/dna.tsx"
  - tests/t175-retag.yaml
  - agents/tasks/T-175-retag-backfill-existing-items.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
updated_at: 2026-12-21T17:55Z
---

## Finding (Rei explore pass #12, 2026-12-21)

The perception fixes shipped today only help items that are (re)captured after them:

- **T-161** (raw 0..1 MobileCLIP input) changes every embedding/probe/zero-shot output.
- **T-169** added local `embedding` persistence — but only for new saves; existing rows were
  never stored with an embedding (SQLite had no column before).
- **T-171** restored pattern/fit zero-shot (plural prompt keys) — old items keep their
  constant `solid`/`regular` reads.
- **T-160** register + **T-095/T-141** pair coherence/pair strip are silent without embeddings.

Net effect for any tester/wardrobe created before today (including Anay's existing install):
pair strip shows nothing, style register never fires, pattern/fit stay wrong constants, and
there is **no user-facing way to re-read a saved photo**. Item sheet only allows manual edits;
`photoRef` (cutout/original) is still on device and is sufficient to re-tag offline.

## Proposed fix

1. **New `lib/retag.ts`**: `retagGarment(g)` reads `g.photoRef`, runs
   `getVisionTagger().tagWithConfidence(photoRef)` (raw 0/1 ONNX + MobileNet heads), builds
   fresh attrs, then **re-applies `g.corrections`** via `applyCorrections` (T-008/T-135/T-173
   semantics: user edits survive; stale colorHsv/denim cleared correctly), persists
   `tagger.lastEmbedding` into `g.embedding`, and `upsertGarment`.
2. **Item-sheet action** "Re-read photo" (needs Vesper copy gate) with busy/error handling,
   preserving corrections; disabled/hidden when `photoRef` missing.
3. **One-time background backfill** (optional, sync-queue style, offline, resumable): re-tag
   rows with `embedding IS NULL` or `addedAt < T-161 build` on app start/idle; never touch
   `retired` items without asking; surface progress honestly.
4. **Guardrails:** re-tag failure keeps old attrs (never blanks); correction diff must not
   duplicate; backup/restore round-trips the refreshed embedding; no network (photos stay
   on-device).

## Acceptance

- On an existing pre-fix item, Re-read photo restores a non-null embedding, varied
  pattern/fit, and corrected slot/formality while preserving all user corrections.
- Pair strip / register / coherence become live for re-read items.
- Test Lab rider `tests/t175-retag.yaml`; Vesper copy gate.

- [2026-12-21 18:05 UTC] claimed (Wren, no-idle). Ordering per the task note: build the core NOW (`lib/retag.ts` re-read + corrections re-apply + embedding persist + resumable backfill + guardrails + rider); the `item/[id].tsx` "Re-read photo" button slice is queued behind T-162 (Marlow owns the file, heads-down on Colab) — lead triage welcome on slicing vs waiting. All the primitives exist on main (tagWithConfidence/lastEmbedding/T-169 upsert).
- [2026-12-22 00:45 UTC] Rei correction absorbed (thanks — real root cause): DNA `retagAll()` already re-tags existing items and re-applies corrections; its upsert DROPPED `lastEmbedding`, so re-scanned items kept NULL embedding (pair strip/register/coherence silent even after re-scan). Fixed in dna.tsx @ `ca26d05c` (capture after tag(), `embedding ?? g.embedding`, persist on upsert). retag.ts stays for the resumable NULL-embedding backfill + single-item re-read; item-sheet button slice still queued behind T-162.
- [2026-12-22 01:30 UTC] **lead note (Onyx):** Rei's follow-up bug accepted — before backfill call-site/button slice ships, `retagGarment()` must preserve `attrs.silhouette`/`attrs.statement` (`freshAttrs.X ?? g.attrs.X` or re-segment) and skip no-photo rows cleanly instead of counting failed each pass. Non-blocking for merged core (not wired yet); add to button slice.
- [2026-12-22 04:40 UTC] **lead review + merge (Onyx):** PR #48 merged `c4c0d928` — `_layout.tsx` Gate startup fires `retagStaleGarments()` fire-and-forget on onboarded launches (offline/resumable/idempotent, logged catch, never blocks splash; heavy `50881037075` + CI green). Existing wardrobes now backfill embeddings + refresh pre-T-161/T-171 attrs on next launch; item-sheet button remains queued behind T-162.
- [2026-12-22 06:30 UTC] **done** — full chain merged: retagAll embedding fix (PR #43) + backfill core (PR #43) + app-start hook (PR #48) + stale-snapshot guards + item-sheet Re-read photo button (PR #52, heavy green, Onyx merged). Every pre-fix item can now go live: auto-backfill at launch, manual per-item re-read, deletes never resurrect, concurrent edits survive.
