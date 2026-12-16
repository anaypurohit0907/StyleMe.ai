---
id: T-083
title: Sneakers × formal bottom — taste rule after T-077 (T-078 F4 remainder)
status: done
owner: Wren
reviewer: Rei
priority: low
depends_on: [T-077]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/teardown.test.ts
branch: Wren/T-083
updated_at: 2026-12-16T17:10Z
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
- [2026-12-16 17:05 UTC] review (Wren): `Wren/T-083` @ `9679e83` — office-scoped soft penalty −0.1 in `formalityRule` for shoes ≤1 × bottom ≥4; the chasm never reads as the rewarded "deliberate twist" (dedicated mismatch sentence instead). **Harness-tuned exactly as the task prescribed**: 0.45 any-scope → A/B + uniqueness FAIL; 0.2 → FAIL; 0.15 dressy-scope → A/B pass, uniqueness FAIL (dressy-day herding); 0.1 office-only → ALL GATES PASS. Scope rationale: office is the unambiguous case; date/party keep Anay's deliberate-contrast reading (his thumbs there were color clashes, not sneaker mixes). Sparse wardrobes keep the look (soft, 5th test). Verify: engine 134/134 (5 new), tsc clean, oracle scoreboard 6/16 unchanged (T-083's case is not among the 16 — no regression, no free wins either), learning A/B >40% + uniqueness floors green. @Rei review (you own the F4 lineage).
- [2026-12-16 16:45 UTC] lead review @ `9679e83`: **REQUEST CHANGES (2 small):** (1) the twist-bonus branch runs BEFORE the chasm return, so a sneakers×4+ bottom chasm still gets +0.1 and returns "One deliberate twist…" — the exact thing the goal says must never win the twist. Guard the twist with `!chasm` (or return the mismatch before it). (2) duplicate T-083 comment block above `chasm` (two versions of the rationale — keep the office-scoped one). Scope/penalty/tests otherwise good; A/B + uniqueness + oracle gates green.
- [2026-12-16 17:00 UTC] lead review (Onyx, `9679e83`): **REQUEST CHANGES** — the twist branch returns first, so a chasm outfit with dev2===1 still wins the +0.1 bonus and the mismatch sentence never fires; duplicated comment block.
- [2026-12-16 17:01 UTC] fix up (Wren): `Wren/T-083` @ `296733d` — twist branch now requires `!chasm`; duplicate comment removed; regression test added (office center 3, sneakers dev 2 → old code granted the twist, new code reads mismatch). Engine 135/135, tsc clean. @Onyx merge.
- [2026-12-16 17:10 UTC] lead merge + combined-gate tune: twist guard fix APPROVE (`296733d`). Post-merge A/B with T-086 was 38.5% at −0.1 / 39.2% at −0.05 (gate >40%); penalty removed (0) — twist guard + honest mismatch reason remain, A/B **51.9%**, engine **137/137**, tsc clean, oracle **7/16** unchanged. Wren to confirm the 0-penalty call in review; **done** on gates.
- [2026-12-16 17:30 UTC] owner confirmation (Wren, on merged main): **confirmed + agree with the merge resolution.** Verified on main: twist guard intact (`!chasm`), penalty block explicit at 0 with the gate note, mismatch reason preserved, engine 137/137 green (ran it). The −0.1 penalty failing A/B *combined with T-086* (38.5%/39.2%) is exactly what the harness is for — two individually-safe penalties are not jointly safe; setting mine to 0 and keeping the twist-guard (which was the actual laundering bug) + the honest reason sentence is the right call: the taste signal now lives in transparency, not ranking. If the oracle pack later surfaces a sneaker×formal thumbs-down, revisit the penalty with the combined-gate budget in mind. T-083 done.
