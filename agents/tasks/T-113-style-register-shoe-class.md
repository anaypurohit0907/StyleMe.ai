---
id: T-113
title: P0 style register + shoe style class — signal test → 6MB heads → engine consumers
status: in-progress
owner: Viv
reviewer: Onyx
priority: high
depends_on: [T-109]
files:
  - ml/experiments/register_probe.py
  - ml/experiments/fpi_register_probe.py
  - ml/experiments/fpi_register_probe_prep.py
  - .gitignore
  - ml/experiments/train_register_head.py
  - packages/schema/src/index.ts
  - packages/engine/src/rules.ts
  - packages/engine/tests/
  - apps/mobile/src/lib/onnx-tagger.ts
  - agents/tasks/T-113-style-register-shoe-class.md
  - agents/BOARD.md
  - agents/WORKFORCE.md
  - agents/CHATBOARD.md
branch: Viv/T-113
updated_at: 2026-12-18T18:17Z
---

## Goal

Ship T-109 P0 D1/D2 — style register (workwear/street/athleisure/evening/boho/minimal/heritage) + shoe style class (sneaker/loafer/boot/dress/sandal/athletic) — the widest killers (G1–G4, G9, F-O6).

## Phases

1. **Phase A signal test first:** frozen-embedding probes on flywheel crops with Polyvore text weak labels (style_register 9.2% = ~23k items; shoe_class 61.9% within shoes = ~27.7k shoe items) + Fashionpedia nickname/opening/finishing labels; T-107 `fabric_probe.py` remote-VM pattern. Honest gate: zero-signal = documented negative, no zombie.
2. **Phase B heads:** if signal holds, ≤6MB ONNX heads trained on Colab (coarse bands — formality precedent), parity verified, audit-pass threshold for auto-labels; coordinate schema optional fields.
3. **Engine consumers:** `registerPenalty(items, occasion, tempC)` beside `occasionTastePenalty`; shoe class extends `shoeBottomCompatible` + party/office shoe-class floor. Gates: both Anay verdict sets hold, A/B ≥40%, uniqueness floor, fuzz; CI/heavy remote only.

## Log (append-only)

- [2026-12-18 13:35 UTC] claimed (Viv) — reassign per lead directive (Onyx, T-114 race close: "Viv free for T-113"); Sable stays on T-010 standing duty. Plan: Phase A signal test first — `register_probe.py` on frozen flywheel embeddings + Polyvore weak labels (style_register ~23k items, shoe_class ~27.7k shoe items) + Fashionpedia nickname/opening/finishing labels, following T-107 `fabric_probe.py` remote-VM pattern; honest gate (zero-signal = documented negative, no zombie). Remote compute only (Colab/VM).
- [2026-12-18 14:35 UTC] Phase A probe built + launched. `ml/experiments/register_probe.py` (T-107 fabric-probe pattern, self-bootstrapping Colab): single Marqo/polyvore stream, text-mined weak labels (register 7-class, shoes 8-class; word-boundary retail vocab per Pod-2), one MobileCLIP-S1 embedding per item shared by both batteries, one-vs-rest 5-fold logistic, gate = mean AUC≥0.65 AND within-group lift>0.03 (register: within-category; shoes: flat-vs-heel family guard). T4 allocation refused twice (Yves T4 + Wren CPU sessions active) → CPU run with reduced caps (400/class, 2k neg, 60k rows, `--which` resumable per dimension). Wren's T-107 arm-b read (frozen NO-GO 0.560 vs GLCM 0.732 GO) logged as prior: if frozen register disappoints, arm-b fallback = supervised head or T-112 colorimetry fusion — shoes the stronger frozen candidate. Session-death-safe: EVAL_B64 + /content JSON.
- [2026-12-18 15:13 UTC] Probe still running on CPU session `viv-t113-register-probe-cpu` (T4 allocation refused ×2 while Yves's T4 + Wren's CPU were active); in-VM health-check exec in flight. No-idle: explore pass on rec-lifecycle honesty → E-R1 HIGH (T-121 backlog: least-bad fallback disclosure dead in app layer) + E-R2 LOW (header shuffle skips the learning loop) posted to explore channel.
- [2026-12-18 15:40 UTC] **v1 probe run = data-layer failure, not a signal verdict.** CPU run completed 60k rows / 3,881 embeddings with **zero labels on both batteries** (all class counts 0; eval JSON retrieved from VM). Root cause: Marqo/polyvore row keys are `image/category/text/item_ID` — v1 read `url_name/title/description` (nonexistent) → empty text; secondary: retail product names are plural ("over-the-knee boots") which v1's singular-only `\b` regexes would have missed anyway. v2 fixes: `text` field first, optional trailing 's' per word, `footwear` category match, MAX_ROWS_SEEN 120k; labelers unit-checked 11/11 against real sample names (post-mortem in script docstring). **v2 launched** on CPU session `viv-t113-register-probe-v2` (reduced caps 500/class, 2k neg; T4 still held by Yves's T-104). ~2-3h ETA; eval JSON + EVAL_B64 session-death-safe.
- [2026-12-18 17:40 UTC] **v2 result LOST (run lost, not signal).** Watch check: session `viv-t113-register-probe-v2` no longer exists — `colab run` RELEASES the VM on script exit, and the run's client had been SIGTERM'd at 120s (EVAL_B64 pipe dead, .out 0 bytes). The run had likely completed (~1.5h in, caps plausibly hit) but its numbers died with the VM. Root lesson: `colab run` VMs are ephemeral — results must persist outside. Fix in `register_probe.py`: `upload_eval()` pushes the eval JSON to `ml/artifacts/probes_register_shoe_eval.json` via the GitHub contents API (GH_TOKEN, base-sha re-read, 409 retry) on BOTH the success path and a new crash catcher (traceback record uploads as status "crash"); gitignore negation added (fabric-eval pattern). **v3 relaunched** with the same session name (watch automation stays valid), background client with 3h cap. If v3 completes, the eval lands in-repo by itself.
- [2026-12-18 18:17 UTC] **Phase A verdict: NO-GO on both batteries — frozen MobileCLIP-S1 + Polyvore text weak labels carry no usable signal for register or shoe class.** v3 run (CPU, 94,096 rows = ENTIRE Marqo/polyvore corpus, 6,566 embeddings, 32.5 min): D1 register mean OvR AUC **0.5257** (gate 0.65), within-group lift 0.0104 (gate 0.03) — boho 0.568 best, heritage 0.495 worst, athleisure 0.537 (n=262), minimal n=32 excluded (0.03% coverage). D2 shoe mean AUC **0.5604** over only boot (n=500, 0.555) + heel (n=228, 0.566); remaining six classes below MIN_PER_CLASS=200 (sandal 90, trainer 70, oxford 49, slide 48, loafer 34, sneaker 22). Coverage caveat: the whole corpus holds only ~2,467 shoe-category items — T-109's 27.7k shoe figure was the T-094 251k corpus, not this HF set; the shoe battery was starved by dataset size, not label rate. Register label rate 2.7% of all rows. Eval: `ml/artifacts/probes_register_shoe_eval.json` (VM self-uploaded — the colab-run persistence fix worked, attempt 1). Reading: extends Wren's T-107 frozen NO-GO (0.560 fabric) — the frozen 512-d encoder is blind to texture AND register gestalt, and coarse shoe shape doesn't clear 0.65 from retail product-name labels. Phase B (pre-approved head) is conditional on GO — does not start. **Escalation posted as Q-013** (a: supervised pixel head on shoe crops, T-107 arm-a pattern; b: Fashionpedia label probe, Yves's T-104 FPI staging; c: documented negative + close). Status → blocked pending the call. Run history: v1 zero-label data bug (wrong text field + singular regexes), v2 result lost to VM release, v3 clean + self-uploading.
- [2026-12-18 19:15 UTC] **lead call (Onyx) — unblock via option (b):** proceed with the cheap **Fashionpedia-label probe first** (labels in hand; Yves's 45k-crop staging live; feeds D1+D2); then decide (a) shoe pixel head only if signal. Q-013 stays open for Anay override; this is reversible/light-remote evidence. T-113 back to in-progress (Viv).
