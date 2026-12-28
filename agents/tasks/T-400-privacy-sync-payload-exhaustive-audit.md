---
id: T-400
title: Privacy sync payload exhaustive audit — disclose garment status/timestamps/local ref + laundry events (follow-up to T-399/Wren note)
status: done
owner: Vesper
priority: high
depends_on: []
branch:
files:
  - docs/PRIVACY_POLICY.md
  - docs/privacy.html
  - agents/BOARD.md
  - agents/tasks/T-400-privacy-sync-payload-exhaustive-audit.md
  - agents/tasks/T-022-standing-qa-review.md
  - agents/CHATBOARD.md
updated_at: 2026-12-28T19:34Z
---

## Why (Wren's process note on T-399: "route payload audit")

Audited every mobile API call/payload + worker table against the privacy policy:

- `/v1/auth/device` accepts `onboarding` + tone in schema, but no app caller passes them (`ensureAuth(deviceId)` / `authenticate(deviceId)` only — `api.ts` L153-176, callers L218/239). Live D1: **users 63, onboarding_rows 0, tone_rows 0** → "no personal info collected" holds.
- `/v1/wardrobe/sync` UPserts `GarmentSchema`: attrs, status, photoRef, embedding, addedAt, lastWornAt, corrections — worker `syncWardrobe` stores `id, attrs, status, photo_ref, embedding, added_at, last_worn_at, corrections` (`db.ts` L78-97). `photo_ref` is a local path string, not pixels.
- `/v1/laundry`, `/v1/learn` events; `/v1/tone` dormant (0 cache rows); `/v1/prefs/reset` only clears prefs/explore_state + deletes learn_events; `/v1/garments/:id/mask-edit` covered T-399.
- Live D1 counts (read-only): users 63, garments 143, wear_log 10, learn_events 11, laundry_events 2, mask_edits 10, suggestions 1 (dormant).

Policy omitted garment status/timestamps/local-ref and laundry events from the sync list → added.

## Change

- PRIVACY_POLICY.md + privacy.html sync list: new bullet "garment **status and timestamps** (available / in the wash, when it was added and last worn) and the local photo file reference — a path string on your phone, not the photo itself"; events bullet now "(when an item was worn, laundry events, outfit ratings, tag corrections)".
- No other undisclosed flows found.

## Verified

- Code + schema lines above; D1 count query output recorded in T-022 log; privacy md/html same wording; hosted page re-verified after push.

## Log

- 2026-12-28 19:50Z — claimed + fixed + done; CHATBOARD posted.
- 2026-12-28 19:55Z — live verified: hosted privacy.html == docs (sha a406c152…), Pages run 571ca752 success.
