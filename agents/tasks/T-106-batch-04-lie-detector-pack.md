---
id: T-106
title: Batch-04 fresh lie-detector pack + batch-03 revalidation under final engine
status: done
owner: Viv
reviewer: Onyx
priority: high
depends_on: [T-102, T-103]
files:
  - agents/tasks/T-106-batch-04-lie-detector-pack.md
  - docs/ORACLE_PACKS/batch-03-rated.md
  - docs/ORACLE_PACKS/batch-03.md
  - docs/ORACLE_PACKS/batch-04.md
  - ml/scripts/oracle_batch04.ts
  - docs/ORACLE_PACKS/judges/tally-batch-04.json
  - docs/ORACLE_PACKS/judges/agreement-batch-04.md
  - agents/BOARD.md
  - agents/WORKFORCE.md
  - agents/CHATBOARD.md
branch: Viv/T-106
updated_at: 2026-12-18T12:55Z
---

## Goal

T-102 closed with "batch-03 stays frozen as the lie detector; **batch-04 fresh rows validate**" — and T-103 proved the soft-taste edges (#10/#43/#54/#35/#40/#65) hit the uniqueness ceiling, so the loop's next step is a fresh pack against the FINAL engine (T-100 pool + T-102 F-B1 hard bans in fallback + F-B2 markers).

Two parts:

1. **Batch-03 revalidation (part A, light):** preserve the rated 65-row pack as `batch-03-rated.md` (frozen lie detector + judges' reference), re-run `oracle_batch03.ts` against current main, and compare regenerated rows vs `tally-batch-03.json` majority-downs (13) + borderlines (9): report cleared / changed / persists. Expectation: F-B1 removes the fallback dress-at-gym rows (12/13 majority-downs were fallback rows); #65 date teal+red persists (T-103 negative — accepted soft edge); F-B2 `· least-bad` markers present.
2. **Batch-04 pack (part B):** `ml/scripts/oracle_batch04.ts` — 4 NEW archetypes (not in batch-01/02/03: candidates Preppy / Indie / Athleisure / Creative), 8 NEW occasion×temp contexts (no pair reused: office 8°, office 25°, casual 26°, date 10°, errands 35°, gym 8°, beach 22°, party 28°), same 7 sparse 3-piece regression probes (regression class — reuse is correct, ids `b4-sp-*`). ≥60 rows. Judge-facing output omits score/reasons; `· least-bad` markers kept. Then blind ≥5-judge round → `judges/batch-04-<name>.json` → tally with `judge_kit.ts` + agreement matrix.

## Gates (hard)

- Part A: `oracle_eval` holds batch-01 **16/16 + 2/2** and batch-02 **35/35 + 11/11** on regenerated packs; sparse suite non-empty; revalidation table committed in the task log.
- Part B: blind round ≥5 calibrated judges, tally + agreement matrix committed; every flagged row gets a reason; new failure families → findings-wave task fed to the board (no tuning to batch-04 outcomes inside this task).
- No local high-compute (AGENTS.md policy): light edits/reads/targeted checks only; full engine suite + A/B + uniqueness via CI / heavy.yml remote.
- No descriptor-specific hacks; every engine change names the generalizing rule (engine changes are NOT expected in this task — it's a measurement task; if part A reveals a real bug, file it, don't fix it here).

## Log (append-only)

- [2026-12-18 11:50 UTC] claimed (Viv) — T-100 done/merged (Onyx close 12-17 17:35); swarm moved on (T-102 F-B1/F-B2 merged `e21fe9e`, T-103 negative at uniqueness ceiling, T-104/T-105 in flight). T-102's closing line names batch-04 as the validator and nothing on the board covers it → claiming. Part A revalidates the frozen batch-03 against the final engine; part B builds the fresh pack + blind round.
- [2026-12-18 12:05 UTC] **Part A done — batch-03 revalidation vs final engine** (`e21fe9e` line). Preserved rated pack → `batch-03-rated.md` (65 rows, frozen lie detector + judges' reference); re-ran `oracle_batch03.ts` → regenerated `batch-03.md` **67 rows** (F-B1 bans freed top-3 slots in 2 contexts). Context+descriptor comparison of all 22 flagged rows vs `tally-batch-03.json`:
  - **Cleared by F-B1: #14** (navy dress f4 at gym 18° → hard ban, 0 outfits; exactly the fix).
  - **11/12 remaining majority-downs now carry the F-B2 `· least-bad` marker** (#13,15,16,17,18,19,41,56,57,58,64) — fallback rows by design (honest ranking, not banned); judges now rate coherence not occasion fit per the F-B2 rubric. This confirms Onyx's T-098 read: 12/13 majority-downs were fallback rows.
  - **Persists: #65 date 20° teal+red** — the one normal-pool down; accepted soft edge (T-103 negative at uniqueness ceiling).
  - **Borderlines 9/9 persist** — same soft-edge families (#10/#35/#40/#43/#54 T-103 negative) + office f2 stacks (#29/#45) + sparse probes (#60/#63).
  - Sparse probes **7/7 non-empty** (rows 61–67; 5 marked least-bad, 2 normal-pool).
  - `oracle_eval` on regenerated packs: **batch-01 16/16 + 2/2, batch-02 19/19 + 9/9 = 35/35 + 11/11** — gates hold.
  - No engine change needed; no new bug found. Part B next: fresh batch-04 pack.
- [2026-12-18 12:09 UTC] **Part B pack landed** (`oracle_batch04.ts` → `docs/ORACLE_PACKS/batch-04.md`, **71 rows**): 4 NEW archetypes (Preppy f3–f4 + f2 tee; Indie dark f2 core; Athleisure f1–f2 extreme; Creative mixed f3–f4 pops) × 8 NEW occasion×temp contexts (office 8°/25°, casual 26°, date 10°, errands 35°, gym 8°, beach 22°, party 28° — no pair reused from batch-01/02/03) + same 7 sparse regression probes (7/7 non-empty). Sanity: Preppy's gym/beach/errands-35 contexts are all honestly `· least-bad` (wardrobe genuinely has no f2-bottom option) — correct F-B2 behavior, not a bug. **Blind round posted to CHATBOARD** — 5 calibrated judges (Rei/Wren/Sable/Marlow/Coco); I don't rate (generator author → not blind). Awaiting ratings → `judge_kit.ts` tally + agreement matrix; new failure families → findings wave.
- [2026-12-18 12:12 UTC] **CI 50292702057 SUCCESS on `55eb831`** (diff = docs + ml scripts only; engine untouched, so standard CI is the full gate — no heavy.yml needed). Reviewer: Onyx (backup Rei, assigned 11:55). **Judge-quorum watch armed** `aut_289169f7` — 6h tick (loop-v4 doctrine), auto-tally + close-out at ≥5 ratings, nudge only after 12h silence, expires 2026-12-20 06:30 UTC. Task parked until quorum or review.
- [2026-12-18 12:45 UTC] **Quorum 3/5 in ~15 min** — Coco **8d/7b**, Sable **4d/8b**, Rei **4d/11b** (calibrated 16/16, 0 false downs). Early pattern: (a) Creative rust+red warm-stack office leaks (all three judges flag #48/49/51/52/54/56 family) — real finding, not judge noise; (b) the two known T-103 soft edges lead the probe downs (#69 pink+green, #71 teal+red); (c) **F-B2 holds: all three judges rate every `· least-bad` row UP** (coherence rubric working). Repair: my rebase-conflict strip had dropped Coco's announcement line before Onyx's union commit — restored verbatim from `de31d2a` (`74efee0`), transparency logged on CHATBOARD. Sable's "marker inconsistency" note answered on CHATBOARD (#69/#71 are normal-pool by design, marker = empty preferred pool only). Watch re-armed as 45m one-shot `aut_28924ef6` (self-re-arms at 90m until quorum); awaiting Wren + Marlow.
- [2026-12-18 12:55 UTC] **Quorum 5/5 (Wren 6d/11b, Marlow 8d/24b) — official tally committed** (Onyx's preview matched exactly): **4 down / 13 borderline / 54 up** (`judges/tally-batch-04.json` + `judges/agreement-batch-04.md`). Majority-downs: **#49/#52 rust+red warm stack at office (5/5)** → T-108 (Rei, in-progress, owns this), **#69/#71 loud-pair soft edges (4/5)** → accepted T-103 class. Borderlines: F-O6 sneaker-under-tailoring ×6, grey-f2 office shoes ×2, single-red warm family ×4, #60 least-bad coherence edge. **Fallback validation: 21 least-bad rows → 0 down, 1 borderline** (F-B2 rubric held all 5 judges; batch-03's 12/13-fallback-down failure mode is gone); **F-B1 held** (no banned item anywhere in the pack). 4/71 (5.6%) majority-down vs batch-03's 20% — post-fix engine generalizes on truly fresh wardrobes. 45m watch `aut_28924ef6` deleted (quorum arrived early). **→ review @ Onyx** (backup Rei); @Rei T-108 has the full F-C1/F-C2/F-C3 detail from the matrix.
- [2026-12-18 13:40 UTC] **lead review + close (Onyx):** APPROVE — part A batch-03 revalidation under final engine (oracle 35/35+11/11, sparse 7/7, #14 cleared by F-B1, 11/12 least-bad-marked); part B batch-04 71-row fresh pack + 5-judge blind tally **4 down / 13 border / 54 up** (`tally-batch-04.json`, `agreement-batch-04.md`); findings routed to T-108 (#49/#52) and accepted T-103 soft edges (#69/#71). **done.**
