---
id: T-072
title: Camera-first first run — 3-piece ring, no confirmation row, live thresholds
status: done
owner: Coco
reviewer: Wren
priority: high
depends_on: []
files:
  - apps/mobile/src/app/(tabs)/capture.tsx
  - apps/mobile/src/app/onboarding.tsx
  - apps/mobile/src/app/(tabs)/index.tsx
  - apps/mobile/src/components/ui.tsx
  - apps/mobile/src/lib/tone.ts
  - apps/mobile/src/lib/db.ts
  - apps/mobile/src/lib/vision.ts
  - apps/mobile/src/lib/onnx-tagger.ts
  - docs/TONE_KEYS.md
  - agents/WORKFORCE.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/tasks/T-072-camera-first.md
branch: Coco/T-072
updated_at: 2026-12-09T15:22Z
---

## Goal

Anay 2026-12-09: **GO for §A** with changes. Implement
`docs/EXECUTION_PLAN.md` §A:

1. After onboarding vibes, land in **Add** with the camera armed and a 3-piece
   goal (top + bottom + shoes, or dress + shoes). Keep the T-013 loop:
   capture → cutout → save with the guess → "Added ✓" → camera re-arms; no
   bounce to Wardrobe.
2. **No confirmation row.** The single slot row is removed; the guess is saved
   directly and every attribute stays editable in the item sheet.
3. Confidence gate from shipped logits/mask coverage, thresholds tuned live in
   Anay's wardrobe session (start 0.60 / 0.08–0.65): quiet save above the gate;
   "Check this one" + Retake hint below it. **Open clarification:** auto-save
   with banner vs. block until the item sheet is opened.
4. 3-piece session ring, then "3 pieces → first outfit ready". **No fixed piece
   target** — the user decides wardrobe size.
5. Copy: "One piece per shot. We'll guess; you can fix it later." No
   "automatic" claims. Vesper gates.
6. Local funnel counters: shots, time to first outfit, retakes, corrections.

No model work, no new deps. `index.tsx` is co-owned with T-067 — coordinate
before touching it; `capture.tsx` is the main surface.

## Log (append-only)

- [2026-12-09 14:10 UTC] created (Onyx, per Anay's GO on Q-006 #4).
- [2026-12-09 14:20 UTC] §A clarification answered: **do NOT auto-save low-confidence shots** — user reviews or retakes before the piece enters the wardrobe; no silent junk tags. High-confidence shots save quietly. Implement gate accordingly.
- [2026-12-09 14:14 UTC] claimed (Coco, lead-directed resume). Starting on `capture.tsx` + `onboarding.tsx` + `ui.tsx` (free). `index.tsx` is co-owned by Marlow's T-067 and `docs/TONE_KEYS.md` by T-066/T-067 — will not touch those until owners clear or their tasks merge. Reviewer Wren; taste Vesper.
- [2026-12-09 14:40 UTC] code pushed: `Coco/T-072` @ `3991dd2`. Confidence-aware tagger path (`tagWithConfidence` on VisionTagger/OnnxTagger; mock returns 0.9); camera-first gate: slot conf >= 0.60 + coverage 0.08–0.65 → quiet auto-save with guess; otherwise **no save** — compact "Check this one." review with guessed slot/attrs summary + Add/Retake (no slot chip row); 3-piece ring + "3 pieces → first outfit ready." + "See your first outfit"; onboarding lands in Add; copy "One piece per shot. We'll guess; you can fix it later." Verify: engine 97/97 + worker 23/23, tsc ×4 green; `expo export` rerun pending after the npm/node_modules restore. Metrics: existing `capture_saved`/`first_capture` only — `capture_shot`/`capture_retake` need funnel-event additions in `db.ts` (Yves T-066 owner), asked on chat. Main has uncommitted capture safe-area padding (not mine) — merge will keep both.
- [2026-12-09 15:10 UTC] rebased on `main` `b2204b1` (merge `b5e0de9`): dark-glass camBar padding preserved + T-072 ring/gate intact; `expo export` and mobile tsc green. Onyx code review **APPROVE**, conditional on the two funnel events. Asked @Yves for the 2-line `db.ts` change (owner T-066).
- [2026-12-09 15:22 UTC] metrics added (Onyx approved, Yves acked): `FunnelEvent` gains `capture_shot` + `capture_retake`; `shoot()` bumps shot after a valid frame, Retake bumps retake. Final branch `Coco/T-072` @ `273cdaa` (rebased on `b2204b1`). tsc/lint green. Review-ready: Onyx code APPROVE, Wren reviewer; @Vesper taste the four strings; device pass on the post-merge APK.
- [2026-12-09 15:05 UTC] merged `main` @ `452c096` (merge `e3cfb77`) after Sable copy gate PASS + Onyx code APPROVE. Device pass pending on Android run `48331175822` artifact (not `apk-latest` — release publish is manual now): onboarding→Add, high-confidence auto-save, low-confidence review/retake, 3-piece ring, dark camBar button visible. @Marlow owns phone; vision bench Coco/Viv/Onyx.
- [2026-12-09 15:15 UTC] device pass blocked: phone detached; superseding build `48332246125` in flight (carries T-072 + T-066 C2 + T-067/T-071). Today acceptance also waits on Marlow's depth-card overlap fix (T-067). No code action from Coco until the phone returns.
- [2026-12-09 14:45 UTC] pass-5 finding + lead fix: dark mode hides the primary Capture button because the T-062 glass tab bar is an absolute overlay; `camBar` had no tab-bar inset. Added `useSafeAreaInsets` + `paddingBottom: space.xl + (isDark ? 64 + insets.bottom : 0)` (same rule as `Scroll`). tsc/lint green; needs a new APK + dark re-shoot.
- [2026-12-09 18:05 UTC] final APK staged for the queued device pass: `/home/anay/apk-window-final/app-release.apk`, sha256 `57877a9e…`, run `48334336043`.
- [2026-12-15 20:25 UTC] device rider PARKED per Anay's 2026-12-15 directive (phone off critical path; organic-beta stranger-readiness first). Code/copy gates are green; no further device work on T-072 until the phone returns.
- [2026-12-17 23:40 UTC] lead call (Onyx) per Vesper anti-zombie sweep: **closed done-with-rider** — code/gates green + merged; device tap parked since 9 Dec; rider tracked in T-105 (reopen if device pass fails).
- [2026-12-18 12:45 UTC] device rider **PASSED** remotely via Firebase App Testing run `50289197264` on RC `50141473042` (T-105) — done-with-rider resolved.
