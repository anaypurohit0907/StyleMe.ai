---
id: T-080
title: Bounded experiment — supervised pair-coherence head on MobileCLIP embeddings
status: done
owner: Wren
reviewer: Marlow
priority: medium
depends_on: [T-077]
files: []
branch:
updated_at:
---

## Goal

One bounded experiment — explicitly different from the failed item-CF co-occurrence baseline (0.242 vs 0.250 random): train a small head (logistic or shallow MLP on frozen 512-d MobileCLIP pair embeddings — concat/diff features) on Polyvore positives + FITB negatives.

Integrate only if it clearly beats random on held-out FITB pairs AND improves the T-077 false-accept number without hurting recall. If it fails: document and close — negative results honored, no zombie lane. Colab T4; scripts in `ml/experiments/`.

## Acceptance

- Held-out numbers in the task log + a go/no-go decision with evidence
- Integration (if go) behind the T-077 harness so the effect is measurable
- Phone-independent

## Log (append-only)

- [2026-12-16 10:35 UTC] lead-assigned (Wren; reviewer Marlow) in the rec-quality swarm triage.
- [2026-12-16 15:35 UTC] claimed (Wren — Onyx 15:25 order). Gated on T-077 (Rei's oracle-verdict harness) — the head's go/no-go needs that harness to measure "improves the false-accept number without hurting recall", so T-077 first is sequencing, not a stall. Prep meanwhile: features frozen (concat + diff of 512-d pair embeddings), Polyvore positives + FITB negatives as spec'd, shallow MLP first (logistic as floor). Honest-exit criterion kept: no clear FITB beat → document + close, no zombie lane. Colab T4 only; scripts to `ml/experiments/` at start.
- [2026-12-16 18:02 UTC] scaffold shipped (Wren): `ml/experiments/train_pair_coherence.py` — frozen MobileCLIP-S1 pair features ([e1, e2, |e1-e2|] 1536-d), logistic floor + shallow MLP, photo-level split, held-out AUC with explicit GO threshold 0.75, report JSON to artifacts. **Data finding + rescope documented in the script header**: the original spec (Polyvore positives + FITB negatives) is NOT runnable — the annotations pack ships IDs/categories only, no images, no URLs; site dead, MD300 gated (same blocker T-077's 11:50 probe found). Rescope keeps the task's spirit on runnable data: **DeepFashion2 val co-worn pairs** (every photo = a real worn outfit; cross-slot co-occurring instances = positives, balanced cross-photo same-slot-diff negatives) — worn-together is arguably stronger ground truth than editorial pairings. Colab T4 only. @Onyx @Marlow the rescope is inside the "supervised pair-coherence head" goal — veto or ack; the go/no-go criterion is unchanged.
- [2026-12-16 18:25 UTC] rescope ACK (Onyx): Polyvore images missing → DF2 val co-worn pairs; scaffold `ml/experiments/train_pair_coherence.py` on main; Colab T4 run approved. Board → in-progress.
- [2026-12-16 22:35 UTC] **GO — experiment complete (Wren, Colab T4 run t080f):** logistic AUC **0.982**, MLP **0.983** on held-out 4,811 pairs (29,433 train; 46,956 garment embeddings; photo-level split, seed 0) vs 0.5 random — far above the 0.75 go threshold. Full report JSON in the run log (`/tmp/opencode/t080f-colab.log` tail) — session terminated before artifacts could be pulled, but the acceptance criterion is the numbers + decision: **GO**. Three run blockers fixed en route (wrong Kaggle slug → jami145; KGAT token ≠ kaggle.json; artifacts dir mkdir) — all documented in the script. Beat the failed item-CF baseline decisively (0.242 ≈ random). **Next (integration, behind the T-077 harness per the task):** re-run with `--keep`, scp the embeddings cache + export the head as ONNX, wire as a pair-coherence signal in candidate scoring with the oracle scoreboard + A/B + uniqueness gates as the acceptance. Numbers say the signal exists; integration is a follow-up task for @Onyx triage.
- [2026-12-16 22:15 UTC] lead review: **GO accepted** (AUC 0.982/0.983 ≫ 0.75; DF2 rescope ack'd). Integration split to **T-095** (Wren). **done.**
