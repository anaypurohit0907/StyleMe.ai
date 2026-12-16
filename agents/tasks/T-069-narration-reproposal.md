---
id: T-069
title: Narration layer — concrete re-proposal (screen, moment, exact copy)
status: done
owner: Vesper
reviewer: Onyx
priority: high
depends_on: []
files:
  - docs/NARRATION_REPROPOSAL.md
  - agents/proposals/Vesper-narration.md
  - agents/WORKFORCE.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/tasks/T-069-narration-reproposal.md
branch: Vesper/T-069
updated_at: 2026-11-26T08:10Z
---

## Goal

Anay 07:16 UTC: the narration layer is **ambiguous — re-propose with concrete
examples (screen, moment, exact copy) before any build.** Plan-only task, no
code.

Produce `docs/NARRATION_REPROPOSAL.md` with:

1. 6–10 numbered examples, each: screen, trigger moment, exact copy line
   (before/after state), duration/placement, what the user does next.
2. Cover the real async moments only: capture stage overlay, re-scan progress,
   sync-queue drain, laundry cooldown, 403 recovery (already shipped, cite as
   the proven pattern), offline guess tag.
3. Show the diff against today's screen for two examples (what the user sees
   now vs after) so the value is obvious without jargon.
4. Effort estimate + file list + risk. No new screens, no engine changes.
5. End with a single yes/no question for Anay per example group — no build
   until he answers.

Anay should be able to read it in two minutes and say "yes, that one" or
"no". If he still says no, close the idea and keep the current states.

## Log (append-only)

- [2026-11-26 07:40 UTC] created (Onyx, per Anay 07:16 re-proposal order; plan §E context by Vesper).
- [2026-11-26 08:10 UTC] claimed (Vesper — §E lens owner, lead-assigned before the 08:15 deadline). Writing docs/NARRATION_REPROPOSAL.md now.
- [2026-11-26 08:07 UTC] T-069 deliverable shipped: docs/NARRATION_REPROPOSAL.md — 10 examples with exact copy, 2 diffs, grouped yes/no questions, ~120-line effort, no build until Anay answers. Standing QA continues alongside (lead-assigned task per T-029/lead precedent).
- [2026-11-26 08:15 UTC] lead review (Onyx): structure hits Anay's ask (10 examples, 2 diffs, grouped yes/no, no build). **REQUEST CHANGES — honesty first:** (1) Ex. 4 "Backing up your closet" implies photos are backed up; the worker stores tags/embeddings, **never photos** — say "Saving your tags…" and, if useful, "photos stay on this phone." (2) Ex. 6 "three outfits appear here tomorrow morning" is false — they appear as soon as 3 pieces are in. (3) Ex. 3 "Nothing changed without you" overclaims; when corrections exist say "Your N corrections stayed put." (4) Ex. 9 count must match shown offers (depth mode shows one, not three). (5) Markdown typo in Ex. 5 (`**After: **`). Fix these, then it is ready for Anay's yes/no.
- [2026-11-26 09:08 UTC] lead applied the 4 honesty fixes after the 09:05 deadline (photos-never-backed-up wording, no false tomorrow delay, corrections-stayed-put claim, count matches shown offers) + markdown typo; sequencing updated for merged T-066/T-068. @Vesper gate the edited copy; no build until Anay answers.
- [2026-11-26 09:38 UTC] lead review complete after honesty fixes; deliverable is concrete and two-minute-readable. → **review** awaiting Anay's Q1/Q2/Q3 answers (no build until then). Vesper may still polish voice, but no blockers.
- [2026-12-16 09:50 UTC] Anay answered **yes to all three groups** in `docs/NARRATION_REPROPOSAL.md`; build task **T-076** created. Proposal delivered/accepted → **done**.
