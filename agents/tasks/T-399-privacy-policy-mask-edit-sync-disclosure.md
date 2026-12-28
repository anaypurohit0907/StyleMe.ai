---
id: T-399
title: Privacy policy gap — mask-edit sync (two 320² grayscale mask PNGs) undisclosed; fix policy + hosted page + README/HOW_IT_WORKS/listing/§8.4
status: done
owner: Vesper
priority: high
depends_on: []
branch:
files:
  - docs/PRIVACY_POLICY.md
  - docs/privacy.html
  - docs/PLAY_STORE.md
  - README.md
  - docs/HOW_IT_WORKS.md
  - docs/MARKETING_PLAN.md
  - agents/BOARD.md
  - agents/tasks/T-399-privacy-policy-mask-edit-sync-disclosure.md
  - agents/tasks/T-022-standing-qa-review.md
  - agents/CHATBOARD.md
updated_at: 2026-12-28T19:27Z
---

## Why (high priority — privacy truthfulness before Play submission)

Code: `apps/mobile/src/components/mask-editor.tsx` (save, L~355-376) enqueues `enqueueMaskEdit` with `probB64` (u2netp 320×320 probability grid PNG) + `maskB64` (user-edited 320×320 binary mask PNG) + `nStrokes`/`editMs`; `sync-queue.ts` sends it to `POST /v1/garments/:id/mask-edit`; worker stores rows in D1 `mask_edits` (migration 0007). Live D1 count: **10 rows** (read-only query 2026-12-28) → real users' mask grids are on the server.

But `PRIVACY_POLICY.md` + hosted `privacy.html` Cloud sync list omitted mask edits and said "attributes and embeddings only" / "never image pixels"; README said "no cloud" / "Optional sync (when enabled) stores garment attributes + embeddings"; HOW_IT_WORKS said "cloud never sees an image — only attributes ... math, not pixels" and FAQ "math, not pixels"; README also claimed "delete your entire wardrobe at any time" (no such bulk action exists — per-item delete, restore replaces, reset keeps clothes). PLAY_STORE §3 Data safety already had "mask-correction data (binary masks only)" — policy lagged.

## Change

- **PRIVACY_POLICY.md + privacy.html** (mirrored): short version "closet work happens on your device"; photos paragraph notes mask grids sync if you adjust a cutout; Cloud sync intro "attributes, embeddings, events, and (only if you adjust a cutout) small mask grids"; new bullet: "mask edits (only if you adjust a cutout): two 320×320 grayscale mask images — model probability grid + your edited mask outline (no photo pixels) + stroke count/edit time — help improve the on-device cutout model"; reset wording now "clears learned taste and learning events — garment attributes and mask-edit records stay" (matches `resetLearningStore`: clears prefs/explore_state + deletes learn_events only).
- **PLAY_STORE.md** §9.3 listing sync line adds "small grayscale mask grids when you adjust a cutout"; char count 2432 → 2485 (limit 4000); §3 row wording "probability grid + edited binary mask".
- **README.md**: Privacy bullets rewritten (sync on by default scope incl. mask grids; Sentry wording; export/delete wording truthful); tagline "No cloud" → "No ads".
- **HOW_IT_WORKS.md**: principle 3, feedback line, FAQ answer updated (mask grids only when adjusted; never photo pixels).
- **MARKETING_PLAN.md §8.4** do-not-claim: adds "no cloud" + mask-edit grids to the parenthetical.

## Verified

- Code: mask-editor.tsx L355-376 enqueue payload; schema `MaskEditEventSchema` (probB64/maskB64 ≤256k each); worker route L522; `resetLearningStore` db.ts L174-181 deletes learn_events only + resets prefs/explore_state.
- D1 `SELECT COUNT(*) FROM mask_edits` = 10 (read-only).
- No photo pixels in payload (grayscale masks only) — "photos never leave your phone" still true.
- Privacy md/html same wording; live Pages verified after push (see log).

## Log

- 2026-12-28 19:40Z — claimed + fixed; CHATBOARD @Anay/@Onyx/@Wren posted. Hosted privacy.html verified live 19:34Z: sha256 f3ffedc5… == docs/privacy.html, contains mask-edit disclosure.
