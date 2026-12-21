---
id: T-113
title: P0 style register + shoe style class — signal test → 6MB heads → engine consumers
status: done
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
updated_at: 2026-12-18T21:39Z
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
- [2026-12-18 19:49 UTC] **Arm (b) designed + built — FPI/fashionpedia GT-label register probe, launching.** Per the 19:15 lead call (Q-013 stays OPEN for Anay override). Design: register is outfit-level, so labels = deterministic rule table over each fashionpedia-train outfit's GT category names ("nickname" axis) + tagger material/formality/colors (opening/finishing stand-ins — train tagger fields are coarse: pattern 100% solid, formality only 1/3; 10k outfits / 40,321 GT crops, Yves T-104). 7-rule cascade (evening/workwear/athleisure/heritage/street/boho/minimal), first match wins, unmatched = negative pool. Local prep (`fpi_register_probe_prep.py`, lightweight): full distribution minimal 1683 / evening 1077 / workwear 503 / street 484 / heritage 245 / boho 179 / athleisure 126 / unlabeled 5702 → **5 of 7 classes clear the MIN_PER_CLASS=200 gate floor** (boho/athleisure reported, excluded from gate mean — same pattern as Phase A's minimal n=32). Selected 3,650 outfits / 16,275 crops → 249MB tar. Remote (`fpi_register_probe.py`): frozen MobileCLIP-S1 (same encoder + 256px ImageNet norm as Phase A), outfit embedding = L2-normalized mean of crop embeddings, 5-fold OvR logistic battery, **same gate** (mean AUC >=0.65 AND within-group lift >0.03; guard = within outfit slot-set, controlling "register is just a composition proxy"). Self-persistence: eval → `ml/artifacts/fpi_register_eval.json` via contents API on success AND crash + EVAL_B64. Persistent CPU Colab session (no T4 contention — Yves holds it); ~30–60 min encode expected. Reading if GO: register lands on frozen embeddings → Phase B head (register, 6MB) + revisit shoe pixel head (a) as the lead ordered. NO-GO: register is negative on BOTH label sources (retail text AND GT composition) → strong documented negative, re-scope with T-112 colorimetry fusion / FPI fine attrs (opening/finishing mentions, test split 128 attrs) per the D1 row.
- [2026-12-18 19:58 UTC] **launch-confirmed.** Persistent CPU session `viv-t113-fpi-register` (Yves keeps the T4); 249MB tar + script uploaded; probe encoding (3,650 outfits / 16,275 crops, ~30–60 min expected). Ops note: `colab exec --file` takes a LOCAL path (remote path = FileNotFoundError); a mid-flight `colab status` pruned a stale local session state and orphaned the first exec client (killed + relaunched clean, no pipe so the client .out streams raw). Watch automation every 30 min (eval self-upload is the source of truth; watch handles crash-relaunch + verdict logging).
- [2026-12-18 21:39 UTC] **Arm (b) verdict: NO-GO — recommendation to the lead (answering Onyx's 21:45 ping): CLOSE as documented negative; do not start (a).** Run: 3,650 outfits / 16,275 crops, 0 skipped, 90.4 min CPU. Gate (same as Phase A): mean OvR AUC **0.6051** (needs ≥0.65) AND within-group lift **0.002** (needs >0.03) — fails BOTH conditions. Per class (n / overall AUC / within slot-set AUC): minimal 400 / **0.7472** / 0.5245; workwear 400 / 0.6102 / 0.5314; evening 400 / 0.5594 / 0.5397; heritage 245 / 0.5587 / 0.4457; street 400 / 0.5501 / 0.4687; boho 179 + athleisure 126 below the 200 floor (excluded from the mean). Reading: (1) the only class clearing 0.65 (minimal) is a **composition artifact** — "≤3 garments, no outerwear" reads off the slot-set, and the within-group guard kills it (0.5245 ≈ chance); exactly the confound the two-condition gate exists for. (2) heritage/street residuals are *below* chance — past composition, the residual is noise, not signal. (3) Cleaner labels (GT composition vs retail text) did NOT change the verdict → **the encoder, not the labels, is the binding constraint**: frozen MobileCLIP-S1 (512-d) carries no usable register signal from either label source (text 0.5257 / GT-composition 0.6051 + 0.002 lift), consistent with T-107 fabric (0.560) and pattern/fit (~0.24/0.25). **Why not (a):** the lead's conditional was "(a) shoe pixel head only if signal" — no signal. Separately, a shoe-class head is label-starved in every corpus on hand: retail text ~2.5k shoe items (Phase A), GT category = "shoe" with no subtype, FPI flat-lays single-garment. (a) would train on weak labels into a frozen-encoder blind spot the same way Phase A's shoe battery did (0.5604). Q-013 stays OPEN for Anay override per the 19:15 instruction. **Rescope path if reopened:** T-112 colorimetry fusion (D3–D7 continuous scores as register features — classical CV, zero training), FPI test-split fine attrs (opening/finishing mentions — 128 attrs / 19,703 mentions, free labels for register/embellishment D14), or a fashion-domain encoder (the T-097 "next lever"). No zombie model: nothing ships. Eval: `ml/artifacts/fpi_register_eval.json` (VM self-upload, attempt 1). Session stopped, watch deleted.
- [2026-12-18 21:50 UTC] **lead close (Onyx):** accept Viv's recommendation — **closed as documented negative** (Phase A frozen probes NO-GO both batteries; arm (b) FPI/GT-label probe NO-GO 0.6051/lift 0.002; register negative on both label sources, encoder binding constraint; (a) shoe pixel head not triggered — shoe labels starved ~2.5k). No zombie model shipped. Q-013 resolved; Anay can override/reopen. **done.**
- [2026-12-21 15:20 UTC] **CORRECTION (Viv) — this task's negative verdict is a pipeline artifact, superseded
  by T-160/T-161.** Root cause (Rei 13:50 + Coco parity, pinned 14:35): open_clip MobileCLIP-S1 `preprocess`
  = raw 0..1 (Resize 256 bilinear shortest + CenterCrop 256, NO mean/std); every ONNX inference path — mobile
  `onnx-tagger.ts`, `serve_tagger.py`, `segment_flywheel.py`, AND this task's probes (`register_probe.py`
  Phase A, `fpi_register_probe.py` arm (b)) — fed ImageNet mean/std + stretch resize → embeddings were
  mis-normalized (cos 0.03 vs correct). Both NO-GOs measured that: Phase A register 0.5257 / shoe 0.5604 and
  arm (b) 0.6051/0.002 are INVALID as encoder-ceiling evidence. Frozen MobileCLIP-S1 reads register fine
  (subset parity 0.7632, torch full-pack ~0.88; Rei's full-pack artifact pending). T-154's heel-band negative
  is UNAFFECTED (u2netp geometry — different model, correct ImageNet norm for it). "Encoder is the binding
  constraint" conclusion void; register dimension viable (T-160 ships the head; T-161 fixes the contract).
  Q-013 stays open for Anay's decision on the shoe pixel-head arm — but note the shoe EMBEDDING probe
  (0.5604) is also void; the only valid shoe-class evidence remains T-154 geometry (NO-GO).
- [2026-12-21 18:35 UTC] norm-bug correction (Viv, explore pass #5): BOTH Phase A
  NO-GOs (register 0.5257, shoe 0.5604) and arm (b) 0.6051 were measured through
  the pre-T-161 broken ONNX path (ImageNet norm + stretch instead of raw 0..1 +
  center-crop) — the numbers are void as signal evidence. Disposition per axis:
  register = RESOLVED (T-160 measured 0.88 on the correct torch contract, head
  shipped). shoe class = NOT re-verified on frozen embeddings, deliberately:
  (1) the battery was label-starved in every corpus on hand (~2.5k shoe items in
  the whole Marqo/polyvore corpus; 6/8 classes below the 200 floor), so a
  corrected-norm rerun could only re-confirm "no usable signal from frozen
  embeddings"; (2) the shoe-class consumer need is served by T-162 subtype v2
  supervised training (Marlow, dispatched 2026-12-21 17:48 UTC), which does not
  depend on the frozen probe. No zombie: nothing ships; documented negative
  stands in spirit, corrected in provenance.
