# StyleMe Engine — Deep Dive

`@styleme/engine` is the pure-TypeScript outfit engine. It takes a wardrobe, an
occasion + weather context, and the user's learned preferences, and returns up to
3 complete outfits with per-outfit reasons. It is dependency-free (schema types
only), deterministic for a given `(userId, day, wardrobe, context, prefs,
exploreState)`, and runs both in the Cloudflare worker and offline in the app.

This document tracks the **actual code** in `packages/engine/src/` as of
2026-12-25. Rule name shorthand (`T-xxx`) refers to the task/verdict that
introduced the rule.

---

## 1. Inputs

### Garment (`packages/schema/src/index.ts` → `Garment`)

Each garment has `status` (`available` / `washing` / `retired`), `corrections`,
and `attrs`:

| Attribute | What it feeds |
|---|---|
| `slot` (`top`/`bottom`/`dress`/`outerwear`/`shoes`/`accessory`) | completeness, candidates, rule gates |
| `subtype` (e.g. `blouse`, `sandals`, `loafers`, `scarf`) | venue/footwear/accessory gates |
| `colors[]` (16 palette names) | color harmony, loud-pair bans, neutral checks |
| `pattern` / `fit` / `formality` (1–5) | pattern + formality rules, silhouette |
| `season` (`winter`/`spring`/`summer`/`fall`/`all`) | candidate season filter |
| `material` / `fabric {class, confidence}` | heat/cold/rain fabric rules |
| `statement` (0–1, accessories) | statement-mass scoring |
| `silhouette` / coverage | silhouette/coverage proxies (`silhouette.ts`) |

Optional learned signals: garment embeddings (pair coherence, style register),
`corrections` (user overrides that re-weight attributes).

### Context (`RecommendContext`)

- `occasion` — one of the 33 `OCCASION_KEYS` in the schema (`office`,
  `work-from-home`, `date`, `gym`, `yoga`, `stay-home`, `rainy-day`, …), mapped
  by `occasionFamily()` to 7 behavioural families (`office`, `date`, `party`,
  `beach`, `errands`, `gym`, `casual`).
- `weather { tempC, isRaining }` — drives the weather rule and temp-banded gates.
- `now` — used only for the deterministic exploration seed/day key.

### Preference vector & weights

- `PreferenceVector` (`preference.ts`): EWA over user picks — `formalityCenter`,
  `n` (number of events), color/pair preferences. `occasionCenter` blends 70%
  occasion band center + 30% `prefs.formalityCenter`.
- `EngineWeights`: per-rule multipliers (`DEFAULT_WEIGHTS` in `rules.ts`).
  `blendWeights()` mixes hand weights with ABO-learned notebook weights (50/50).
- `ExploreState` (`explore.ts`): per-signature posteriors for the anti-herd
  exploration layer.

---

## 2. Pipeline

```mermaid
flowchart TD
  A[Wardrobe + context + prefs] --> B[Filter status=available & season]
  B --> C{Candidates?}
  C -- no --> C1[Season fallback at 18°C] --> D
  C -- yes --> D[generateCandidates: top+bottom or dress, + shoes]
  D --> E[scorePass: hard gates + 9 weighted rules]
  E --> F[Attach coat if cold/rain + safe accessory]
  F --> G{Any clean candidate?}
  G -- no, candidates exist --> H[scorePass leastBad=true: relax occasion + taste]
  H --> I[Least-bad pool: rules demote + add honest notes]
  G -- yes --> J[Rank + signature dedupe max 2 per signature]
  I --> J
  J --> K[Fill to topK from dropped if needed]
  K --> L[Exploration re-rank]
  L --> M[Greedy diversity: REUSE_PENALTY 0.35]
  M --> N[Top 3 outfits + reasons + meta]
```

Key steps in `index.ts → recommend()`:

1. **Candidate generation** (`candidates.ts`): slot completion — `(top + bottom)
   or (dress)` plus `shoes`; outerwear and accessory are *engine-attached* when
   the context calls for it (coat when `tempC < 19 || isRaining`, accessory from
   the occasion-safe pool). If the season filter empties the wardrobe the engine
   retries at `18°C` and sets `meta.seasonFallback`.
2. **Hard gates** (before scoring): `completenessRule`, `shoeBottomCompatible`
   (shoe class/formality vs bottom), `hardOccasionBan` (true impossibilities like
   dress bans at gym/beach, smart shoes at gym/beach), `hardLeastBadBan`
   (pink+green loud network banned in the least-bad pass only), `occasionCompatible`,
   `tasteCompatible` (the preferred/clean pool gate, T-097 preference pool).
3. **Weighted rules** (`RULES`, 9 entries): every rule returns
   `{ score, text }`; a non-finite score disqualifies the candidate (only
   `neverMix` personal bans do this in normal flow). Score is multiplied by
   `DEFAULT_WEIGHTS[key]` (or blended weights) and added. Reasons are recorded
   when `|score × weight| ≥ 0.05`.
4. **Add-ons** (post-rule): `coherenceAdjustment` (`(pairCoherence − 0.5) × 0.4`,
   silent without embeddings), `registerPenalty` (style-register mismatch,
   soft/confidence-weighted), statement mass is one of the 9 rules.
5. **Least-bad fallback** (T-097): if no candidate passed the clean-pool gates but
   candidates exist, the engine re-runs scoring with `leastBad = true`
   (relaxing occasion + taste gates), ranks the least-bad options down, and
   carries honest mismatch notes. `meta.leastBadFallback` tells the UI.
6. **Dedupe + fill**: at most 2 outfits per `outfitSignature` (kept best first);
   if fewer than `topK` remain, fill from dropped distinct outfits.
7. **Exploration** (`explore.ts`): Beta-sampled signature re-rank, strength
   `min(0.55, 0.1 + 0.05 × min(prefs.n, 9))`, deterministic seed
   `${userId}:${YYYY-MM-DD}`.
8. **Greedy diversity**: pick best `final − reuse_count × 0.35` until `topK`
   outfits; engine-attached pieces (coat/accessory) are exempt from the reuse
   tax.
9. **Meta**: considered / droppedByStatus / droppedBySeason / exploredSignatures
   / missingSlots / unavailableSlots / seasonFallback / leastBadFallback /
   skippedNeverMix / seed.

### Default weights (`DEFAULT_WEIGHTS`, `rules.ts`)

| rule | weight | rule | weight |
|---|---|---|---|
| color | 1.0 | rotation | 0.7 |
| formality | 1.2 | preference | 0.8 |
| silhouette | 0.8 | occasion | 1.0 |
| pattern | 0.6 | statement | 0.4 |
| weather | 0.9 | | |

Completeness gives a fixed `+0.2`. Larger-weighted rules move the total more;
penalty weights (`+2.4`, `+1.2`, …) are applied inside the rule before the
weight multiplier.

---

## 3. Rule families (`packages/engine/src/rules.ts`)

Every rule below is a real function in `rules.ts`; thresholds match constants in
the file.

### Occasion / formality

- `OCCASION_FAMILY_BANDS`: office `3–5` (center 4), date `2–4` (3), party `2–5`
  (3.5), beach `1–2` (1.5), errands `1–3` (2), gym `1–2` (1.5), casual `1–3` (2).
  Every fine occasion inherits its family band via `OCCASION_BANDS`.
- `formalityRule`: distance to band center with `occasionCenter` (70/30 blend with
  `prefs.formalityCenter`); soft penalties outside the band, mood nudge
  (`MOOD_FORMALITY_NUDGE`), sloppy-fit and formal-occasion ceilings.
- `occasionRule`, `silhouetteRule`, `patternRule`, `rotationRule`,
  `preferenceRule`, `statementRule` complete the 9-item registry.

### Weather (temperature + rain)

- Cold: fabric weight check below `12°C` (`coldFabricMismatch`), cold-shorts gate
  below `15°C` (`COLD_SHORTS_MAX_TEMP`), cold funeral `≤15°`
  (`coldFuneralLightMismatch`), cold white heels `≤10°`
  (`coldWhiteHeelsMismatch`).
- Heat: heat-heavy fabrics penalized at `≥26°C` (`heatFabricMismatch` from 26),
  heat-heavy footwear/body rules from `24°C`.
- Rain: `rainFabricMismatch` for delicate fabrics; `rainShortsMismatch` widens the
  shorts gap to `20°C` (warm rain); `rainMissingOuterwear` requires a top layer
  in rain at `10–19°C` (`RAIN_OUTERWEAR_MIN/MAX_TEMP`, band-wide since T-360);
  `hasOpenRainShoes` / `rainShoeMismatch` — open shoes in rain fail preferred at
  any temp (penalty weight 0.35 cold / 0.15 hot for least-bad ranking).
- `weatherRule` combines these into one score + text (`no cover for the rain`,
  `open shoes`, …).

### Venue / occasion gates

Scoped gates added by Anay verdict waves; all are occasion- or family-scoped
and temp-banded:

| Gate | Scope |
|---|---|
| `poolVenueMismatch` (T-349) | pool: tailored wool coat/leather outerwear, jeans, scarf fail preferred |
| `beachJoggersMismatch` (T-357) | beach 30°: joggers/leggings fail preferred |
| `officeCasualWearMismatch` (T-357) | office: sandals `<26°`, chiffon/dressy mismatch |
| `stayHomeOutdoorCoat` / `stayHomeOverdressed` / `stayHomeLeatherJacket` / `stayHomeLeatherSneakers` (T-300/T-331/T-351/T-357) | stay-home-like = `stay-home` + `sick-day` + `work-from-home` (T-331) |
| `weddingLoafersMismatch` / `bootsAtWedding` / `brideWhiteMismatch` (T-342/T-357) | wedding: white/cream body, loafers/boots, bride-white rule |
| `funeralBrightOrFloral` / `funeralSandals` / `coldFuneralLightMismatch` (T-316/T-358) | funeral: bright/floral, sandals, light summer fabric `<15°` |
| `dateWarmMismatch` / `dateSloppyMismatch` / `dateAthleisureMismatch` / `dateRainMissingOuterwear` (T-332/T-356) | date family: warm-date ceiling `24–26°`, sloppy fits, athleisure, cool-rain layer |
| `gym`/`beach` hard bans | `hardOccasionBan` — dress bans, smart shoes at gym/beach, etc. |

### Season-mix coherence

- `mixedSeasonWinterTopSummerBottom` (T-340, T-350, T-359): confident knit/wool
  sweater + shorts/linen at `20–25°C`, scoped to `casual`, `rainy-day` and
  `date`; note **"a sweater with shorts mixes seasons"**, penalty `2.4`.
- `mixedSeasonScarf` (T-337): knit/wool scarf + shorts/linen/chiffon; gym family
  excluded (yoga owns its scarf gate); note "a knit scarf with summer pieces
  mixes seasons".
- `sweaterSandalsMix` / `sweater + sandals` coherence family.

### Color & loud pairs (`color.ts`, rules)

- 16-color curated palette with HSL anchors; 7 neutrals (black, white, cream,
  grey, navy, …); `deltaE` (CIEDE2000), hue distance, measured neutrality.
- `colorHarmony()` (in `color.ts`) scores outfit harmony: neutral anchoring,
  complementary/analogous logic, accent pop, per-slot color mass; `colorRule`
  wraps it (+ personal never-mix pairs → `-Infinity`, `skippedNeverMix`).
- Loud pairs: `TASTE_LOUD_PAIRS` — pink+green is a loud complementary pair
  outside party/date (T-090), teal+red for date (T-229). In the least-bad pass,
  pink+green is **hard-banned** (`hardLeastBadBan`, T-351/T-352) — never
  emitted; `hasLeastBadLoudPair` demotes party/concert loud pairs with +4.5 and
  a note.
- `navyBlackMismatch` (T-229): navy+black dark core without light contrast.

### Accessories & footwear

- `accessoryOccasionAllowed`: stay-home-like rejects accessories at all;
  office/date/party reject indoor hats (`INDOOR_HAT_RE`).
- `shoeBottomCompatible` (T-079 hard gate): shoe class/formality vs bottom;
  `SNEAKER_SUBTYPES` vs dressy bottoms (`sneakerDressyMismatch`).
- `hasOpenRainShoes`: sandals/heels in rain; `coldWhiteHeelsMismatch`.

### Add-on scorers (not in the 9-rule registry)

- `coherenceAdjustment` (T-095): pair-coherence head on garment embeddings;
  `(P(pair) − 0.5) × 0.4`.
- `registerPenalty` (T-160): 7-class style-register head; soft penalty, silent
  without embeddings.
- `exploreScore`: exploration Beta sampling.
- `preferenceRule`: EWA preference vector (formality center + color/pattern
  affinities).
- `gapAnalysis` (`gap.ts`): pure text-only wardrobe gap suggestions.
- `tone.ts`: tone persona word banks (genz / millennial / …) used by the app's
  copy layer — not the scoring path.

---

## 4. Testing & the oracle

- **Unit + property tests**: `packages/engine/tests/*.test.ts` — 80 test files,
  ~600 `it()` cases as of 2026-12-25 (includes the 40-day uniqueness simulation
  in `uniqueness.property.test.ts`).
- **Oracle packs**: `docs/ORACLE_PACKS/batch-01..12` + `mega-pack.md` —
  ~1,610 rows of real `recommend()` output (top 2–3 per context, deduped) across
  founder-rated archetypes × all 33 occasion keys. Rows are blind (no expected
  answers) and `· least-bad` rows are marked; judges rate blind before reading
  each other (`docs/ORACLE_PACKS/JUDGE_PROTOCOL.md`). The mega generator walks
  all 33 occasion keys; cross-context outfit dedupe can fold one occasion's
  top outfit into an earlier context — the 247-row post-wave-12 regen shows
  32/33 as distinct row-occasions (errands 18° rain's top outfit dedupes into
  casual-friday 18° rain).
- **Regression sets**: `batch-06-regen-v2`, `batch-07-regression` (145 rows),
  `batch-09-regen`, `batch-11-regen` — `oracle_eval` must hold `batch-06` 30/30
  and overall 65/65 on every wave.
- **Tally/consensus**: `ml/scripts/judge_kit.ts` (`tally` command) computes the
  3-of-4 consensus (canonical schema since T-328); 4-judge consensus + Anay's
  verdict define the flip targets for each fix wave.

### Convergence (founder verdicts, thumbs-down rate)

| pack | downs / rows | rate |
|---|---|---|
| batch-06 | 30 / 77 | 39.0% |
| batch-06-regen | 5 / 79 | 6.3% |
| batch-08 | 7 / 64 | 10.9% |
| batch-09 | 19 / 76 | 25.0% |
| batch-09-regen | 1 / 83 | 1.2% |
| batch-10 | 4 / 85 | 4.7% |
| batch-11 | 14 / 91 | 15.4% |
| batch-11-regen | 0 / 91 | **0.0%** |
| batch-12 | 2 / 100 | 2.0% |
| mega-pack (238 rows; all 33 occasion keys) | 7 / 238 | 2.9% |

Fresh contexts expose new venue gaps (batch-06→ waves), then regen converges to
zero on the fixed families. Both `batch-11-regen` and the regen halves are
checked on every wave; after wave-12, the 247-row MEGA-PACK regen has all 9
Anay downs cleared/least-bad (T-361) and awaits his re-rate.

---

## 5. File map (`packages/engine/src/`)

| file | purpose |
|---|---|
| `index.ts` | `recommend()` pipeline, `blendWeights`, meta |
| `rules.ts` | rule registry, occasion bands, all gates/penalties/notes |
| `candidates.ts` | slot completion + season filter |
| `color.ts` | palette, deltaE, harmony scoring |
| `coherence.ts` | pair-coherence head (embeddings) |
| `register.ts` | style-register head |
| `fabric.ts` | pixel fabric classifier (GLCM features) |
| `silhouette.ts` | coverage/length perception proxy |
| `preference.ts` | EWA preference vector |
| `explore.ts` | anti-herd exploration |
| `tone.ts` | tone persona word banks |
| `gap.ts` | wardrobe gap analysis |
| `tunables.ts` | central penalty/bonus constants |
| `mask.ts`, `mask-editor.ts`, `zip.ts` | cutout mask cleanup/editor + backup zip |

---

## 6. Design constraints worth knowing

- **No additive nudges as rules** (T-103): new verdicts are fixed-weight gates or
  penalties, not per-row tweaks; `uniqueness.property.test.ts` guards the
  diversity invariant.
- **Hard ban vs least-bad**: true impossibilities stay hard in least-bad
  (T-102 F-B1); coherence/dressiness issues demote to least-bad with an honest
  note instead of hiding the outfit.
- **Copy gates**: every new note string is read-aloud-gated (Vesper) before
  merge; existing gated notes are reused wherever possible.
- **Determinism**: given the same inputs and day, output order is fixed; the
  exploration seed is `userId:YYYY-MM-DD`.
