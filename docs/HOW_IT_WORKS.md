# How StyleMe works — A-to-Z

Plain-English explainer for anyone curious about StyleMe. No ML degree required. Every number and mechanism below is real — verified against the codebase (`apps/mobile`, `apps/worker`, `packages/engine`, `ml/`) on main, Dec 2026.

---

## 1. The problem & the philosophy

Most styling apps do one of two things: they sell you a trend, or they guess from a questionnaire. StyleMe does neither.

**The problem.** People own clothes they already like, but can't see the good outfits hidden in their own wardrobe. Trends change; a good outfit doesn't. The gap isn't "buy more" — it's "see what you already have, correctly."

**The philosophy, in five commitments:**

1. **Anti-trend.** The app doesn't chase seasons or feeds. It learns *your* taste from *your* clothes and *your* feedback.
2. **First-principles styling.** Recommendations aren't vibes — they're explicit, named reasons: color harmony, fabric weight vs. weather, formality vs. occasion, coherence of season and style. Every pick explains itself in plain English (the "why panel").
3. **Privacy-first.** Photos never leave the phone. The cloud never sees a photo — only attributes (numbers and labels), the outfit math, and (when you adjust a cutout) small grayscale mask grids.
4. **On-device intelligence.** The vision pipeline and the whole recommendation engine run *inside the app*, offline. The cloud is a thin sync/backup layer.
5. **Honesty over magic.** When the wardrobe genuinely has no good answer for a situation, the app says so — it shows the least-bad option with a note like "a sweater with shorts mixes seasons" instead of pretending or going empty.

## 2. The journey, step by step

### 2.1 Install & update
The app ships as an Android APK/AAB (arm64). On the GitHub release channel, builds roll through `apk-latest` (the tester build): the in-app **update checker** polls the release feed, shows a real banner, downloads the update, and **verifies the SHA-256 digest** before installing — no silent or corrupt installs. The Play Store build updates through Play instead, with the self-updater switched off.

### 2.2 Onboarding
First run asks three honest questions: your city (for weather), a few vibe chips (your starting taste profile), and wardrobe size. Limits are enforced; nothing is invented from your answers.

### 2.3 Capture → cutout → confirm → save
1. **Photo or gallery.** Point the camera at a garment, or pick from the gallery (multi-select, queued).
2. **Cutout.** A salient-object segmentation model (street-retrained u2netp, T-214/T-233) separates the garment from the background; you can adjust and erase the mask edge. The background becomes clean so tagging sees only the garment.
3. **Confirm — nothing saves silently.** Every capture pauses on a review card showing the tags the vision model proposes: subtype (t-shirt, loafers…), colors, pattern, fit, fabric, formality, season. You edit inline before saving. Correction is a deliberate act, not a hidden override — and your corrections are remembered.
4. **Save.** The garment lands in your local SQLite wardrobe with its attributes and a stored embedding (a numeric fingerprint of how the garment looks).

### 2.4 The wardrobe
A fast, searchable grid of everything you own (200+ items fine). Items carry status — available, worn, laundry, retired — and the app respects it. Bulk actions, nickname search, item detail with full tag editing and wear history.

### 2.5 Picking an outfit
- Open **Today**. The app knows the date, your city's weather, and the occasion you pick (or it suggests occasions ranked by what your wardrobe can actually dress for).
- The **engine** scores your wardrobe: color harmony (ΔE contrast), formality vs. occasion, fabric weight vs. temperature, rain vs. open shoes, season coherence, style-register match, and your learned taste vector.
- You get a **top 3** with the **why panel**: "leather sneakers under a dressy body", "too warm for a date", "open shoes in the rain". Every reason is a named rule, never a black box.
- **No good option?** The app shows the **least-bad fallback** with an honest note. A sparse wardrobe never sees a silent empty screen.

### 2.6 Feedback & the learning loop
Thumbs up/down on picks, and the natural signal of *wearing* something (logged with occasion). Feedback updates your taste profile — on-device and synced to the cloud (anonymous attributes and events only). Corrections you made to tags flow into the training flywheel (anonymized labels, never photos).

## 3. How each piece actually works

| Piece | What it does | How |
|---|---|---|
| **Cutout** | garment on clean background | street-retrained u2netp ONNX salient-object segmentation + editable mask |
| **Embeddings** | numeric fingerprint of each garment | MobileCLIP-S1 image encoder (ONNX, ~89 MB) |
| **Slot classifier** | is this a top/bottom/shoes… and worn-state | three MobileNet probe heads (`slot_background_aug`, `slot_product_mobilenet`, `slot_worn_aug`) |
| **Subtype classifier** | t-shirt vs. blouse, loafers vs. boots… | 15-class subtype v2 MobileNet head |
| **Attributes** | color, pattern, fit, fabric, formality, season | probe heads + zero-shot probes (`probes.json`, `prompt_embeddings.json`, `taxonomy.json`) |
| **Recommendation engine** | top-3 + reasons | pure-TS rules in `packages/engine` — same code in the app and the worker |
| **Local storage** | wardrobe, wear log, meta | SQLite (WAL), one database, photos as files |
| **Cloud worker** | sync, laundry, learn, tone | Cloudflare Worker + D1; **never stores photos** (R2 disabled by design) |
| **Error tracking** | crash/issue visibility | Sentry (dev-only test button included) |

### 3.1 The engine's rule families (all with honest notes)
Color harmony (complementary clashes like pink+green demoted), fabric × weather (wool at 30° is wrong; linen at 8° is wrong), rain rules (sandals in rain, no coat in cool rain), formality (sneakers under dressy at office, chiffon at work, white at a wedding), season coherence (sweater + shorts mixes seasons), venue rules (a tailored wool coat at the pool), home rules (a coat indoors is "ready to leave"), and the **least-bad** layer that ranks fallbacks with disclosure notes. Temperature boundaries are explicit (e.g., date 24° ceiling, heat rules ≥26°), because taste is curves and gates, not vibes.

### 3.2 Two runtime modes — by design
- **Expo Go** runs a deterministic **mock tagger** so the product loop works anywhere.
- **Dev/release builds** run the real ONNX pipeline. Don't judge tagging from Expo Go; it's a stand-in.

## 4. The data flywheel (why it gets better)

1. **Seed datasets.** Fashionpedia, Polyvore, FPI, ABO — public fashion corpora.
2. **Labeling.** Model labels + your corrections (exported, anonymized).
3. **Training.** Colab notebooks (`ml/` 00–05), MobileNet probe heads + MobileCLIP fine-tuning.
4. **ONNX export.** Weights internalized into single-file `.onnx` (an external-data export once broke builds — never again). Small heads tracked in git; the big encoder ships in the `vision-v2` release bundle.
5. **Oracle packs.** The generated-outfit test harness: every pack is a set of real `recommend()` outputs across wardrobes × occasions × weather, with rows marked least-bad where the wardrobe has no clean option.
6. **Judges + Anay.** Four calibrated judges blind-rate each pack (down/borderline); Anay gives the final verdict. Consensus + verdict → **fix waves** → new gates with honest notes → regen → re-rate. The loop is the product.
7. **Convergence.**

| Pack | Fresh-pack thumbs-down rate |
|---|---|
| batch-02 (62) | 30.6% |
| batch-05 (60) | 35.0% |
| batch-06 (77) | **39.0%** ← peak, then the wave system kicked in |
| batch-08 (64) | 10.9% |
| batch-09 (76) | 25.0% (new contexts) |
| batch-10 (85) | 4.7% |
| batch-11 (91) | 15.4% (10 brand-new contexts) |
| batch-12 (100) | **2.0%** |
| MEGA-PACK (238 rated) | **2.9%** across all 33 occasion keys |
| Regen packs (batch-09-regen-v2, batch-11-regen) | **0 downs** — verified fixes hold |

The post-wave-12 regen files — mega-pack 247, batch-12 100, batch-09-regen 83, batch-11 90 (T-361) — cleared or marked least-bad every flagged row and are waiting on the founder's re-rate.

That's the arc: from roughly one bad outfit in three, to under one in thirty across every occasion the product knows — with the fix waves themselves re-verified at zero after Anay's re-rates.

## 5. Release process

1. Every code push to `main` runs CI (typecheck, engine+worker tests, mobile lint, notebook validation); documentation- and coordination-only commits skip it by design.
2. Pushes touching `apps/mobile/**` build an arm64 APK/AAB as workflow artifacts (`android.yml`).
3. `publish.yml` (manual, by verified `run_id`) promotes the exact verified build to `apk-latest` — the release asset lags `main` by design, so the promoted build is always a tested one.
4. Firebase App Testing agent runs device riders from CI; the upload lane uses a GCP service account (screenshot export + app-distribution verified). Real-update e2e rides in January on fresh quota.
5. Testers install from the release link; the in-app checker + digest verification keep everyone on the right build.

## 6. FAQ for curious people

**Does my photo leave my phone?** No. Photos are on-device only. The cloud stores attributes (labels, colors, fabric, formality), embeddings, and — only if you adjust a cutout — two small grayscale mask grids (probability + edited mask; no photo pixels). R2 photo backup is disabled *by design*.

**How does it know what goes together?** It doesn't guess — it computes. Color harmony from ΔE contrast, fabric vs. weather from learned fabric classes, formality vs. occasion from your wardrobe's actual pieces, coherence from explicit season/venue/home rules — then ranks and *explains* each reason in the why panel. Same engine offline and in the cloud.

**How do you test taste?** Oracle packs: hundreds of real generated outfits across 33 occasions × weather × wardrobes, blind-rated by four calibrated judges, final verdicts from the product owner, fix waves with honest notes, regen, re-rate. Taste is measured, not asserted.

**What happens if nothing in my wardrobe fits the occasion?** The app says so honestly — a least-bad outfit with a named reason ("a knit scarf with summer pieces mixes seasons"), never a silent empty screen and never a fake perfect pick.

**Is my data used for training?** Tag corrections feed the flywheel — anonymized labels, never photos.

## 7. Where to go deeper

- `docs/ARCHITECTURE.md` — system diagrams (8 Mermaid views)
- `docs/MOBILE.md` — app internals (routes, SQLite, vision, capture flow)
- `docs/WORKER.md` — API internals (auth, D1, deploy)
- `docs/ENGINE.md` — every rule family in the recommendation engine
- `docs/VISION.md` + `docs/FLYWHEEL.md` — the ML pipeline end to end
- `docs/TESTING.md` — the device test passes and scan-log legend
