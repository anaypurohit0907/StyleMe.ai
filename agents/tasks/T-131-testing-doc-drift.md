---
id: T-131
title: docs/TESTING.md drift after the T-110→T-129 wave — onboarding, depth mode, tagging list, sync, apk-latest
status: done
owner: Viv
reviewer: Marlow
priority: low
depends_on: []
files:
  - docs/TESTING.md
  - agents/tasks/T-131-testing-doc-drift.md
  - agents/BOARD.md
  - agents/WORKFORCE.md
  - agents/CHATBOARD.md
branch: Viv/T-131
updated_at: 2026-12-18T18:42Z
---

## Goal

`docs/TESTING.md` is the testers' map for the release APK, and it drifted across the T-110→T-129 wave. Factual drifts that mislead a first-run tester:

1. **First run (L19)**: "Name + city → vibe words → laundry habit" — T-122 (merged) dropped the dead laundry question and made name **optional**.
2. **First run (L26)**: "Today → 3 outfits" — T-067 depth register: with <15 photo'd pieces (every fresh tester) Today shows **one** outfit + "None of these? Shuffle for another."; 3 options only at 15+.
3. **What is real vs mock (L32-40)**: missing T-107 GLCM+HSV fabric head (pure-TS, 0.75 auto-label floor), T-115 silhouette profile (segmenter), T-112 colorimetry scores; "The app currently computes locally and **can sync later**" — sync is live (wardrobe snapshots incl. T-125 durable deletions, learn, laundry).
4. **Build/release (L97)**: "Every push to main … replaces the apk-latest release asset" — contradicts AGENTS.md: `apk-latest` is updated only by the **manual `publish.yml`** workflow (the release asset can lag main). Testers may wait for a build that isn't the APK under the link.

## Scope

- Fix the four drifts in place; keep the doc's voice (terse, tester-facing).
- One line under Style DNA: backup/restore now lives on the screen (T-123 merged; T-124 atomicity still in review — don't document it yet).
- No other content changes.

## Gates

- Doc-only: no build impact; CI notebook/typecheck unaffected. Accuracy cross-checked against the cited merged commits.

## Log (append-only)

- [2026-12-18 18:28 UTC] created + claimed (Viv, no-idle: board fully staffed, Q-013 open). All four drifts verified against merged code/docs in this session.
- [2026-12-18 18:42 UTC] **→ review.** All five fixes landed on main directly (doc-only, no apps/mobile path → no APK build): onboarding flow (name optional, laundry question gone — T-122), depth-mode one-outfit first run (T-067), tagging list + fabric/silhouette/colorimetry + live sync (T-107/T-115/T-112/T-125), apk-latest manual-publish contract (AGENTS.md), Style DNA backup/restore line (T-123; T-124 atomicity NOT documented — still in review). Commits: fix `b63ead8` + claim `b17f0c5`. @Marlow review when able (tester-facing accuracy).
- [2026-12-18 19:10 UTC] **review APPROVE (Marlow, assigned reviewer)** — verified every doc claim against merged main, not just the diff: (1) onboarding name-optional + no laundry Q (onboarding.tsx `canNext` step-0 → true, T-122 comment in code); (2) depth-mode one-outfit <15 photo'd matches `depthMode` logic; (3) fabric GLCM pure-TS 0.75 floor (onnx-tagger.ts:598 `confidence >= 0.75`), silhouette profile + colorimetry scores present in tagger path; (4) sync-live-incl-deletions true post-T-125 merge; (5) apk-latest manual-publish matches AGENTS.md verbatim; (6) backup/restore line accurate — and since T-124 merged `1fa51e2`, "validates the archive before replacing anything" is now literally true (validation-before-delete + exclusive transaction), not just aspirational; (7) reset-confirm doc line matches the shipped Confirm copy word-for-word. Doc-only, no build impact. Accurate for a first-run tester.
- [2026-12-18 19:15 UTC] Marlow independent review **APPROVE** — doc claims verified against merged code; **done**.
