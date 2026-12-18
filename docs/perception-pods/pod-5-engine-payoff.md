# Pod 5 — Engine-payoff mapping

Owner: Coco (T-109 Phase 1). Scope: which perception dimensions kill which
observed judge findings, and in what order to build them.
Inputs: Anay's batch-01 verdicts + reasoning (`verdicts.json`, F-O1…F-O5),
batch-03/04 judge rounds (incl. T-108 tally preview), engine consumers
(`packages/engine/src/{rules,color,tunables}.ts`), T-107 fabric lane,
T-104 flywheel audit notes. Light analysis only — no heavy compute.

## A. Findings inventory (what the engine still gets wrong, with evidence)

| ID | Finding class | Evidence rows | What the engine lacks today |
|---|---|---|---|
| G1 | Warm red/rust stacks outside party (office/casual/date) | b01 #37/41/42/44; b03 #35/40/65; b04 #48/49/51/52/54/56; T-108 warm-stack office #49/#52 | `warmClash`/`warmStack` tunables operate on coarse color names and no register awareness — rust/red is fine at a party, wrong at office |
| G2 | Sneaker-under-tailoring (F-O6) | b03 #10/#45; b04 #2/3/5/6, #10–12 borders | Shoes are slot+formality only; an f2 sneaker and an f2 loafer are identical to the engine |
| G3 | f3/structured pieces at gym/beach heat | b01 #34–36/#46–48; b03 #13–16/#56–58 | Formality number does not encode athletic-vs-structured or fabric weight |
| G4 | Party formality floor / underdressed for evening | b01 #10/11/32; b03 #41; b04 #18 (border in tally) | No shoe-class floor; f2 shoes under f4 dress reads like daytime |
| G5 | Navy+black (and dark-on-dark) accidental mismatch | b01 #3 | Single hard-coded pair; no general value-contrast dimension (lightness gap) |
| G6 | Autumnal/heavy palette at heat (F-O5) | b01 #19/21 borders; b03 #43; b04 #62 border | `autumnDamp` is a discrete-palette damp; no fabric weight/insulation |
| G7 | Red-shoe pop over cool base jarring | b01 #40/43/46; b03 #64; b04 #51/#70 | `accentPop` bonus has no saturation/vibrancy measure — "red" is a name, not an intensity |
| G8 | Silhouette/coverage & proportion (sparse least-bad coherence, fit balance) | b03 #59–65; b04 least-bad rows 13–17/35–40/59–68 | No length/coverage/volume dimensions; fit is a weak discrete probe |
| G9 | All-f2 weekend wear leaking into office | b03 #17–19/#29; b04 #2/3/5/6 | Register (workwear vs street vs athleisure) absent — formality 2 covers a blazer-less tee and a hoodie alike |
| G10 | Pattern/texture clash | T-092 lift (pattern+pattern 0.91; shared-colour 41% vs 20% chance) | Pattern is a discrete attr; no scale/boldness or pattern-harmony rule |
| G11 | Satin/sheen at gym (task-cited class) | T-109 goal text; Fashionpedia shiny/dull axis | No sheen/luster dimension anywhere in the tagger |
| G12 | Cutout quality noise feeding every probe | T-104 audit #2 (fragmented-mask garbage, low-conf = real errors) | Mask confidence exists (`coverage`) but not a crop-quality gate dimension |

## B. Dimension inventory (append-only table)

| # | Dimension | Human-perception basis | Measurable proxy | Data source | Difficulty | Judge-finding it kills |
|---|---|---|---|---|---|---|
| 1 | **Style register** (workwear / street / athleisure / evening / bohemian) | People name an outfit's "vibe" independent of formality ("that's athleisure", "that's office") | Frozen-embedding probe (multi-class, coarse bands worked for formality) over crops; Polyvore item titles as weak labels | Flywheel crops + Polyvore metadata (T-094) | med | G1, G2, G3, G4, G9 — the single widest killer |
| 2 | **Shoe style class** (sneaker / loafer / boot / dress / sandal / athletic) | "Sneakers with a suit" is a named mismatch everyone sees | Expand shoe subtype labels + crop head (or probe on shoe crops); subtype attr exists but shoe granularity is thin | Flywheel crops, Fashionpedia shoe attrs | med | G2, G4, gym-shoe half of G3 |
| 3 | **Color vibrancy / saturation** (continuous) | "Neon", "muted", "poppy" — intensity of color, not hue name | HSV S mean + p90 over garment pixels, classical CV, zero training | Flywheel crops | easy | G7, G1 (vibrancy mass weighting), retunes `accentPop` |
| 4 | **Color value / lightness contrast** (continuous) | "Dark on dark looks accidental", "washed out" | Lab L* mean per piece + max-min spread across outfit, classical CV | Flywheel crops | easy | G5 (generalizes the navy+black rule), monochrome coherence |
| 5 | **Warmth** (continuous hue temperature) | "Warm palette", "cool palette" — a spectrum, not a family bucket | Hue-angle → continuous warm/cool score per color, classical CV | Flywheel crops | easy | G1, G6 — replaces name-based warm counting (`rust` vs `tan` are one family) |
| 6 | **Garment coverage / length** (sleeve, hem, neckline) | "Cropped", "midi", "long-sleeve", "tank" — length and skin coverage | Cutout mask area fraction of frame (already computed) + bbox aspect; Fashionpedia sleeve/neck/coverage labels for calibration | `segmentGarment` output (existing) + Fashionpedia | easy | G8, beach/gym coverage rules, layering |
| 7 | **Sheen / luster** (matte / satin / metallic) | "Shiny", "satin", "metallic" — surface light response | Specular-highlight stats on crop (high-V low-S pixel ratio, luminance skew) + Fashionpedia shiny/dull labels as supervision | Flywheel crops + Fashionpedia fine attrs | easy–med | G11 (satin-at-gym), evening register, party floor nuance |
| 8 | **Volume / bulk** (relaxed vs slim, continuous) | "Oversized", "fitted", "boxy", "flowy" | Mask fill ratio (mask area / bbox area) + width-profile variance; fit labels to calibrate | Cutout masks + Fashionpedia silhouette attrs | med | G8 proportion rules, layering/temperature |
| 9 | **Fabric weight / insulation** | "Heavy wool at 30° feels wrong" | T-107 fabric head (in progress) + season priors from metadata text | T-107 lane, Polyvore text | med (T-107 owns) | G6, G3 weight half |
| 10 | **Pattern scale / boldness** | "Busy", "loud print" vs "subtle stripe" | Spatial frequency / edge-density stats on crop + existing pattern attr | Flywheel crops | med | G10, pattern coherence |
| 11 | **Accessory mass / statement level** | "Statement necklace", "quiet watch" | Cutout area × vibrancy × sheen of accessory crops | Flywheel crops | easy–med | accessory-occasion leaks (b01 #35 gym accessory), pop cohesion |
| 12 | **Cutout quality / mask cleanliness** | (machine-side) garbage mask = garbage dimension | Existing `coverage` + edge-roughness / fragmentation metric | `segment.ts` output | easy | G12 — gates every other dimension |
| 13 | **Continuous formality** (regression, not 1–5 buckets) | "Slightly dressier" is a gradient | Regression head on crops (coarse bands worked; T-095 head infra adjacent) | Flywheel crops | med | boundary escapes at party/office floors (G4, G9) |
| 14 | **Aesthetic cluster** (preppy / boho / gorpcore / minimal / indie / creative) | People name aesthetics as whole looks | Unsupervised embedding cluster over flywheel embeddings, named by centroid inspection | Flywheel embeddings | med | register-mismatch across contexts; batch-04-style wardrobe mismatch |
| 15 | **Occasion × register fit matrix** | "Athleisure at office" is a matrix cell, not a formality value | Learned/curated penalty table over (register × occasion), consumed via `EngineTunables` | Derived from #1 + verdicts | med | G1, G3, G9 directly |

## C. Priority ranking (build order — payoff × cost)

**P0 — build now (cheap, classical CV or existing data; widest kill):**
1. **#1 Style register** — med difficulty, kills 5 finding classes; also gives #15 its input.
2. **#2 Shoe style class** — med; the named F-O6 mismatch has no other fix.
3. **#3/#4/#5 Colorimetry trio (vibrancy, value contrast, warmth)** — easy, classical CV on crops, zero training; extends existing `warmClash`/`warmStack`/`accentPop`/`tonalLayering` tunables from names to intensities.
4. **#6 Coverage/length** — easy; mask already computed per shot; unlocks coverage rules + silhouette.
5. **#7 Sheen/luster** — easy–med; Fashionpedia already annotates shiny/dull.

**P1 — next wave:**
6. #11 Accessory mass (easy–med, feeds accessory rules).
7. #8 Volume/bulk (med; proportion rules).
8. #10 Pattern scale/boldness (med; closes G10).
9. #13 Continuous formality head (med; kills floor boundary escapes).
10. #12 Cutout quality gate (easy; protects all probes).
11. #9 Fabric weight (T-107 handoff; don't duplicate).

**P2 — longer term:**
12. #14 Aesthetic clusters (med; needs embedding clustering pass).
13. #15 Occasion × register matrix (derived; lands with #1).

## D. Engine consumer map (rule: every dimension lands with a consumer)

| Dimension | Consumer in engine |
|---|---|
| Style register (#1) | new `registerPenalty(items, occasion, tempC)` beside `occasionTastePenalty`; tunables per (register × occasion) |
| Shoe style class (#2) | extend `shoeBottomCompatible` + party/office shoe-class floor in `occasionCompatible` |
| Vibrancy (#3) | `colorHarmony` accent-pop mass uses continuous vibrancy; `warmStack` weighted by vibrancy |
| Value contrast (#4) | `coherenceAdjustment` dark-on-dark damp (generalizes navy+black); monochrome bonus condition |
| Warmth (#5) | replace name-family warm counting in `colorHarmony`/`warmClash` with continuous score |
| Coverage/length (#6) | coverage rules per occasion (beach/gym/office), silhouette balance bonus |
| Sheen (#7) | matte-at-gym / sheen-at-evening penalty in `occasionTastePenalty`; formality nuance |
| Volume/bulk (#8) | layering/temperature rule + silhouette balance in `coherenceAdjustment` |
| Fabric weight (#9) | `heatFormalityPenalty`/`autumnDamp` weight term |
| Pattern scale (#10) | pattern-harmony rule in `colorHarmony`/`coherence` |
| Accessory mass (#11) | accessory-occasion penalty (gym/office) |
| Cutout quality (#12) | gate before probe writes (flywheel + tagger confidence) |
| Continuous formality (#13) | feeds `occasionCompatible` bands + `heatFormalityPenalty` curve |
| Aesthetic cluster (#14) | register-adjacent tie-breaker in exploration |
| Occasion×register matrix (#15) | `EngineTunables` table, searchable by T-091 harness |

## E. Note for consolidation (Onyx)

- The cheapest wins are the classical-CV trio (#3/#4/#5) + coverage (#6) + sheen (#7) — all computable from flywheel crops with zero new training, matching the "classical CV is undefeated" lesson.
- The biggest single lever is #1 Style register — five finding classes collapse into it; it is also the only one that needs new labels, and Polyvore metadata + frozen-embedding probes give two cheap paths.
- Every row above maps to an existing engine hook or a named new tunable — no dimension ships without a consumer.
