# Perception dimensions — consolidated inventory & build plan (T-109)

Anay's order (2026-12-18): map how humans perceive/describe clothes into tunable engine dimensions. Five parallel pods delivered inventories (`docs/perception-pods/pod-1..5`); this doc is the consolidation + measurability triage + ranked build plan (Onyx).

## 1. Consolidated dimension inventory

Deduplicated across pods; each row names a measurable proxy, data source, difficulty, and the judge-finding it kills (G-IDs from Pod 5; F-O/F-N from Anay verdicts).

| # | Dimension | Human-perception basis | Measurable proxy | Data source | Difficulty | Kills | Source pods |
|---|---|---|---|---|---|---|---|
| D1 | **Style register** (workwear / street / athleisure / evening / boho / minimal / heritage) | "That's athleisure" — vibe read independent of formality | Frozen-embedding multi-class probe; Polyvore outfit/item text as weak labels; Fashionpedia nickname+opening+finishing clusters | Flywheel crops, Polyvore metadata (251k), Fashionpedia labels | med | G1,G2,G3,G4,G9 — widest killer | 1,2,3,5 |
| D2 | **Shoe style class** (sneaker/trainer/loafer/oxford/derby/ankle-knee boot/heel band/sandal) | "Sneakers with a suit" is a named mismatch | Expand subtype vocab + small head on shoe crops; retail facets enumerate classes; Polyvore text parse 61.9% within shoes | Flywheel shoe crops, Fashionpedia shoe attrs, Polyvore text | med | G2,G4, gym-shoe half of G3 | 2,5 |
| D3 | **Chroma (saturation) score** | "Muted vs vivid", "loud vs quiet" | Mean HSL S over garment pixels (slot-mass weighted) — already computed in dominantColor path | Flywheel crops (classical CV) | easy | G7, G1 severity scaling | 4,5 |
| D4 | **Value (lightness) score / ΔL contrast** | "Dark on dark looks accidental", "washed out" | Median CIELAB L* per garment + outfit spread | Flywheel crops (classical CV) | easy | G5 (generalizes navy+black), monochrome coherence | 3,4,5 |
| D5 | **Continuous warmth** | "Warm palette" is a spectrum, not a bucket | Hue-arc distance from warm arc (330–60°), S-weighted | Flywheel crops (classical CV) | easy | G1,G6 — measures what warm-stack penalties penalize | 4,5 |
| D6 | **Neutrality score** | "Goes with everything" | 1 − (S above threshold × extreme-value penalty) | Flywheel crops (classical CV) | easy | Retires hardcoded 7-name NEUTRAL_COLORS const; closes F-N5 structurally | 4 |
| D7 | **Vibrancy / pop index** | "That shoe pops" | S × slot-mass per item | Flywheel crops (classical CV) | easy | G7 / F-O4 shoe-pop; replaces 0.75 accent-mass magic number | 4,5 |
| D8 | **Coverage / length** (hem, sleeve, neckline) | "Cropped", "midi", "long-sleeve" | Mask area fraction of frame (already computed) + bbox aspect + width-profile; Fashionpedia length/sleeve labels validate | segmentGarment output + Fashionpedia | easy | G8, beach/gym coverage, layering | 1,2,3,5 |
| D9 | **Sheen / luster** (matte / satin / metallic) | "Shiny", "satin", "metallic" | Specular ratio: top-1% L* − median L*; Fashionpedia shiny/dull labels validate cutoffs | Flywheel crops + Fashionpedia fine attrs | easy–med | G11 satin-at-gym, evening nuance | 1,2,4,5 |
| D10 | **Volume / bulk** | "Oversized", "fitted", "boxy", "flowy" | Mask fill ratio (area/bbox) + width-profile variance; silhouette verbs | Cutout masks + Fashionpedia silhouette labels | med | G8 proportion, layering/temperature | 1,2,3,5 |
| D11 | **Silhouette shape** (A-line/sheath/boxy/bodycon) | Outline gestalt before detail | Width-profile ratios (shoulder/waist/hem) vs per-slot template | Existing u2net masks | med | Silhouette-balance pairings | 2,3 |
| D12 | **Waist position** | Where the eye reads the waist | Width-profile minimum ÷ garment length | u2net masks | med | Proportion-break rules | 1,3 |
| D13 | **Pattern scale / boldness** | Print SIZE read before print identity | FFT dominant spatial frequency + edge density | Flywheel crops (classical CV) | med | G10 pattern clash | 3,5 |
| D14 | **Embellishment register** (bead/sequin/gem/fur/metal/distressed) | "Statement piece" / occasion wear | Rare-class head or texture stats; 93% clean-negative prior | Fashionpedia material/finishing labels | med | G11/statement-piece context escapes (b01 #34/35) | 1,2 |
| D15 | **Denim wash + distress** | Most standardized retail facet | Value histogram + high-frequency edge density | Flywheel denim crops + Fashionpedia | easy | G6 autumnal-at-heat, G9 street register | 2 |
| D16 | **Heel height / shoe construction** | Drives occasion-fit + proportion | Shoe-mask aspect + heel-region contrast; retail band labels | Flywheel shoe crops | easy–med | G4 party floor, G8 proportion | 2 |
| D17 | **Accessory mass / statement level** | "Statement necklace" vs "quiet watch" | Cutout area × vibrancy × sheen | Flywheel crops | easy–med | Accessory-occasion leaks, pop cohesion | 5 |
| D18 | **Continuous formality** (regression) | "Slightly dressier" is a gradient | Regression head on crops (coarse bands worked for formality) | Flywheel crops | med | Boundary escapes at office/party floors | 5 |
| D19 | **Fabric weight / insulation** | "Heavy wool at 30° feels wrong" | T-107 fabric head + season priors | T-107 lane, Polyvore text | med | G6, G3 weight half | 2,5 |
| D20 | **Cutout quality gate** | Garbage mask = garbage dimension | Existing coverage + edge-roughness/fragmentation metric | segmentGarment output | easy | G12 — gates every other dimension | 5 |
| D21 | **Aesthetic cluster** (preppy/boho/gorpcore/minimal/indie/creative) | Whole-look gestalts users name | Unsupervised embedding clusters + tag purity | Flywheel embeddings | hard | Long-game register/novelty (defer) | 3,5 |
| D22 | **Intentionality signal** | Deliberate vs accidental rule-break (F-O3 escape) | Distance-from-centroid + palette backbone score | Embeddings + classical palette stats | hard | F-O3/F-O4 precision (defer until register lands) | 3 |

## 2. Measurability triage

1. **Classical CV today (zero training, highest confidence):** D3–D7 colorimetry (HSL/LAB values already computed and discarded in `dominantColor`), D8 coverage (mask already computed), D15 denim wash, D16 heel band, D20 cutout quality, D4/D7/D17 palette-role structure. Lesson applied: classical CV is undefeated (color); pattern/fit discrete probes failed.
2. **Labeled data already on disk:** Fashionpedia test split has **128 fine attributes / 19,703 mentions / 8,776 masks** (silhouette 4,034, length 3,114, pattern 2,034, finishing 1,939, material 1,906, waistline 1,576, opening 1,115, neckline 892). Free training labels for D1/D8–D14.
3. **Polyvore text weak labels (run, zero CV):** 251,008 items parsed — **56.1% carry ≥1 axis word**; fabric 37.8% (leather 32k, lace 15.4k, cotton 15.3k, suede 10.1k, denim 8.8k), shoe_class 61.9% within shoes, length 11.1%, closure 11.6%, style_register 9.2%, embellishment 8.5%. Bootstraps T-107 fabric labels + D2 shoe class (27.7k labeled shoe items) + D1/D8 weak supervision.
4. **Frozen-embedding probes:** test first for D1/D18 (coarse bands worked for formality; expect weak on fine attrs — T-077 lesson). Use T-107 probe script (`ml/experiments/fabric_probe.py`) pattern on remote VM.
5. **Small supervised heads (≤6MB ONNX):** D1 register, D2 shoe class, D9 sheen, D10 volume, D14 embellishment, D18 continuous formality — Colab training only.

## 3. Ranked build plan (payoff × cost)

**P0 — build now:**
1. **Continuous colorimetry trio + neutrality** (D3,D4,D5,D6,D7) — classical CV, zero training; schema optional continuous fields; consumers in `color.ts`/`rules.ts` (warm-stack scaling, accent-pop, tonal layering, F-N5 structural fix). → **T-112** (Vesper).
2. **Style register + shoe style class** (D1,D2) — the single widest killers (G1–G4, G9, F-O6); Phase A probe/signal test first using Polyvore weak labels + Fashionpedia; then 6MB heads + consumers (`registerPenalty`, shoe-class floor/compat). → **T-113** (Sable + Marlow).
3. **Coverage/length** (D8) — mask already computed; coverage rules + silhouette. Fold into T-110/T-111 follow-up or separate task.
4. **Sheen/luster** (D9) — Fashionpedia shiny/dull supervision; satin-at-gym. Coordinate with T-107 fabric.

**P1 — next wave:** D11/D12 silhouette+waist (shared `silhouetteProfile()` primitive), D10 volume, D13 pattern scale, D17 accessory mass, D18 continuous formality, D20 cutout quality gate, D15 denim wash, D16 heel band, D14 embellishment.
**P2 — longer term:** D21 aesthetic clusters, D22 intentionality, occasion×register matrix (derived once D1 lands).
**Already in flight:** D19 fabric weight — T-107 (Wren, Phase A signal test); D12 cutout quality noise — T-104 flywheel audit notes.

## 4. Guardrails (all builds)

- Every dimension ships with an engine consumer or it doesn't ship (rule from T-109).
- Both Anay verdict sets hold: batch-01 16/16+2/2, batch-02 35/35+11/11, sparse 7/7; A/B ≥40%, uniqueness floor, fuzz; CI/heavy remote only.
- Honest gates: probe/head must pass signal test before model ships (zero-signal = documented negative, no zombie).
- No descriptor hacks; each score is a measured value with a named perception basis.
