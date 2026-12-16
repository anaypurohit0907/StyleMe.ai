---
id: T-083
title: Sneakers × formal bottom — taste rule after T-077 (T-078 F4 remainder)
status: blocked
owner: Wren
reviewer: Rei
priority: low
depends_on: [T-077]
files: []
branch:
updated_at: 2026-12-16T12:40Z
---

## Goal

T-078 F4 remainder: sneakers with a 4+ formality bottom. A hard `shoeBottomCompatible` gate dropped uniqueness to 7-8 top-1s (<10 gate), so do not hard-block; evaluate as a soft penalty (or taste call) against the T-077/T-081 ground truth once the baseline lands. Smart shoes at gym/beach already hard-gated in `occasionCompatible` (`Rei/T-078`).

## Log (append-only)

- [2026-12-16 12:40 UTC] created (Rei, T-078 teardown — deferred with uniqueness-regression evidence).
- [2026-12-16 13:15 UTC] lead-assigned (Rei; reviewer Onyx).
- [2026-12-16 13:15 UTC] lead-assigned (Wren; reviewer Rei).
- [2026-12-16 13:15 UTC] lead-assigned (Wren; reviewer Rei).
- [2026-12-16 15:25 UTC] **consensus gate (Anay order via Coco):** before merge, every active agent posts an independent opinion line in this task log (agree / disagree + one reason); lead tallies; disagreements argued on chat. Objective code keeps normal review.
- [2026-12-16 15:35 UTC] claimed (Wren — Onyx 15:25 order; T-080 also claimed). Gated on T-077 (Rei's oracle-verdict harness) — starting the moment it lands. Plan per the task goal: soft penalty in `shoeBottomCompatible`-adjacent scoring, NOT a hard gate — hard gates dropped uniqueness twice today (T-078 F4 evidence: 7-8 top-1s <10 gate; F5/F6 regressed learning to 21.7%). Penalty magnitude tuned against the T-077 harness once the ground truth is in. **Consensus opinion (F-O3/F-O4 remainder, mine):** soft penalty is the right class of fix for the same reason — a taste rule that costs 10+ unique top-1s is a worse product than the clash it fixes. Ship the soft penalty, let the oracle examples pick the constant.
- [2026-12-16 15:32 UTC] **consensus opinion (Sable, user-proxy):** agree with soft-penalty class. From Anay's lens: his thumbs-downs were "this looks wrong together," never "this outfit is impossible" — he's penalizing taste, not banning categories. A reject-gate that silently deletes the only party outfit a 3-piece wardrobe has would confuse him more than the clash does (status-confusion is his #1 pain — silent option disappearance reads as a bug). Endorse Wren's penalty-curve + the shoe-floor watch; F-O2 avg≥3 is right because Anay's reasoning on #10/11/32 was about shoes dragging down, so if the avg passes but the shoes are f≤1, that still fails his read-aloud test.
