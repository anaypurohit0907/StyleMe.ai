# Pod 2 — Retail attribute schemas

Owner: Marlow (T-109 Phase 1). Scope: how merchants tag items
(ASOS/Amazon/Zalando-style filter taxonomies) — the attribute axes
commercial fashion already standardizes on, with our data sources and
engine-payoff mapping. Light analysis only — reading + what we already
hold (T-094 Polyvore metadata, Fashionpedia fine attrs, flywheel crops).

Row fields per task: **dimension · human-perception basis · measurable
proxy · data source · difficulty · judge-finding it kills** (G-classes
per pod-5's findings inventory).

## Why retail schemas matter

Merchants solve the exact problem T-109 names: they convert "how humans
shop for clothes" into filterable attributes at population scale. Every
major retailer converges on the same axes — style register, fit/silhouette,
length, neckline, sleeve, occasion, shoe class, embellishment, denim wash.
These axes survived A/B testing against billions of shoppers; they are the
free priors for our dimension inventory. Two of them (style register, shoe
class) are already Pod-5's P0 build order — retail schemas supply the
label spaces those heads should predict.

## Inventory

| # | Dimension (retail axis) | Human-perception basis | Measurable proxy | Data source | Difficulty | Judge-finding it kills |
|---|---|---|---|---|---|---|
| 1 | **Style register** (workwear / streetwear / athleisure / evening / boho / minimal / heritage) | Shoppers browse by vibe before anything else — every retailer has a top-level style filter; "that's athleisure" is instant and formality-independent | Frozen-embedding multi-class probe on crops; retail style strings as weak labels; Polyvore outfit set titles ("work", "party", "casual friday") as outfit-level labels | Polyvore metadata (T-094, 251k items + outfit titles) + flywheel crops | med | G1, G2, G3, G4, G9 — the widest killer, same as Pod-5 #1; retail supplies the canonical label set |
| 2 | **Shoe style class** (sneaker / trainer / loafer / oxford / derby / boot:ankle / boot:knee / heel:flat-low-mid-high / sandal / slide) | "Sneakers with a suit" — merchants split shoes finer than any other category because that's how people shop them | Expand subtype vocabulary (exists but thin) + small supervised head on flywheel shoe crops; ASOS/Zalando shoe facets enumerate the label space exactly | Flywheel shoe crops (480+ already harvested) + Fashionpedia shoe attrs + existing subtype attr | med | G2, G4, gym/beach-shoe half of G3; retail enumerates the classes our smart-shoe gate hard-codes |
| 3 | **Occasion tag** (work / going-out / day-casual / loungewear / holiday / wedding-guest) | Retail "shop by occasion" is a person-facing filter that bundles register+formality the way users actually think | Mapped through style register + formality (no separate model needed); Polyvore outfit titles carry occasion words verbatim | Polyvore outfit titles (T-094 corpus) | easy (derived) | G9 office-leak, G4 evening floor; gives engine vocabulary for "wrong for occasion" beyond formality numbers |
| 4 | **Silhouette / fit granularity** (skinny / slim / straight / regular / relaxed / wide / oversized / A-line / bodycon / shift / boxy) | Retailers facet fit per garment type — "wide-leg" and "bodycon" are shopping words our single `fit` attr collapses | Mask width-profile (hip-vs-hem width ratio on bottoms; chest-vs-hem on tops) — classical CV on cutouts; subtype text carries the retail label at intake | Flywheel cutout masks (already computed) + Polyvore text | easy–med | G8 proportion/silhouette; strengthens the silhouette rule's vocabulary from 4 values to the retail dozen |
| 5 | **Length** (cropped / regular / long for tops; mini / knee / midi / maxi for hems; short / mid / long for shorts) | "Cropped" and "midi" are first-class filters everywhere; hem length is a proportion signal humans name instantly | Hem-line y-position from cutout mask (bbox lower edge vs garment mass center) + Fashionpedia coverage classes to calibrate | Flywheel cutout masks + Fashionpedia coverage/sleeve labels | easy | G8, beach/gym coverage rules, layering; enables "long sleeves under a summer dress" class checks |
| 6 | **Rise** (high / mid / low — bottoms) | Denim/trouser facet every shopper knows; changes proportion read of the whole bottom | Weak classically; carry as intake label from retail-style subtype text (Polyvore url_name often encodes "high-rise"/"high-waist") | Polyvore text parses | easy (text) | G8 proportion (minor); cheap to carry, low priority to model |
| 7 | **Neckline** (crew / v-neck / scoop / boat / square / halter / turtleneck / off-shoulder) | Retail faceted filter on every top/dress; neckline changes formality + coverage read of the same garment | Hard classically on flat-lay crops (fold occlusion); Fashionpedia neckline fine-attr labels + small head if payoff shows | Fashionpedia fine attrs (Pod-1 overlap) | med–hard | G8 coverage, G4 evening nuance (halter vs crew at party); LOW priority — weak engine consumer today |
| 8 | **Sleeve length** (sleeveless / cap / short / elbow / 3-4 / long) | Universal retail facet; humans read sleeve instantly for weather + formality | Arm-region mask fraction relative to torso band — classical CV; Fashionpedia sleeve-length attr calibrates | Flywheel masks + Fashionpedia | easy–med | G8, G6-adjacent (coverage at heat), weather rules get a real signal instead of material-only |
| 9 | **Embellishment / detail** (solid / graphic / embroidered / sequined / beaded / pleated / ruffled / distressed / metallic-thread) | "Occasion wear" merchandising runs on embellishment — sequins read evening, distress reads street | Texture stats (edge density, specular spot ratio) — overlaps Pod-4 sheen; retail labels supervise the head | Fashionpedia shiny/dull (Pod-1) + flywheel crops + Polyvore text | med | G11 sheen-at-gym, G4 evening register, G10 pattern-boldness; supplies the "satin" class T-109's goal text names |
| 10 | **Denim wash + distress** (raw / dark / mid / light / acid; clean / lightly / heavily distressed) | The single most standardized facet in retail; wash = color value band, distress = texture signal both shoppers and merchants name exactly | Color value histogram (Pod-4 value axis) + high-frequency edge density; label space is small and closed | Flywheel denim crops + Fashionpedia | easy | G6 autumnal-at-heat (dark wash reads heavy), G9 street register; denim is the most common single fabric in the corpus |
| 11 | **Heel height** (flat / low / mid / high — shoes) | Retail splits heels into exact bands; heel height drives both occasion-fit and proportion | Mask aspect + heel-region contrast on shoe crops; retail band labels supervise; overlaps Pod-5 #2 build | Flywheel shoe crops | easy–med | G4 party floor (the "f2 shoes under f4 dress" verdicts are heel-class verdicts), G8 proportion |
| 12 | **Closure/construction** (pullover / buttoned / zipped / lace-up / wrap) | Minor retail facet; mostly invisible in a styled outfit | Carry as intake text attr; no CV proxy worth building | Polyvore text | easy (text), low value | Weak engine consumer — carry the attr, no model; noted for completeness |
| 13 | **Fabric composition / stretch** (cotton / wool / blends; stretch / non-stretch) | Merchants surface composition first — "wool blend" reads warm+dressy before any other signal | T-107 fabric lane owns this (in progress); retail supplies the canonical label list T-107 should predict against | Polyvore text + T-107 | med (T-107 owns) | G6, G3 weight half; listed so the label space is unified with merchant vocab, not invented in isolation |

## Pod-2 recommendations to the consolidator

1. **P0 remains style register + shoe class (Pod-5 order confirmed)** — retail schemas' unique contribution is the *label spaces*: use the ASOS/Zalando style-facet vocabulary (~8–12 register names) and the shoe-facet vocabulary (~10–14 classes) rather than inventing labels.
2. **Cheapest new dimensions retail hands us**: length (mask CV, easy, G8), denim wash (value histogram, easy), heel height (shoe-mask CV) — none need training data we don't already have.
3. **Text-first intake**: Polyvore url_name/title fields (T-094, 251k items) already encode rise/wash/neckline/sleeve words — a pure text-parse could fill these attrs at intake with zero CV, worth a signal test before any head is built.
4. **Deprioritize**: neckline (occlusion-hard, weak consumer), closure (no consumer).

## Signal test — Polyvore metadata text-parse (run 2026-12-18, local, zero CV)

Parsed 251,008 items (`url_name + title + description`, lowercased, substring
match) against the retail axis vocabularies. **No training, no images, no
compute policy violation — pure text.**

| Axis | Items tagged | Coverage |
|---|---|---|
| fabric (20 words) | 94,828 | 37.8% |
| shoe_class (20 words) | 38,334 | 15.3% — **61.9% within category=shoes** |
| length (13) | 27,757 | 11.1% |
| closure (9) | 29,208 | 11.6% |
| style_register (21) | 23,070 | 9.2% |
| embellishment (12) | 21,393 | 8.5% |
| stretch (3) | 9,694 | 3.9% |
| neckline (16) | 8,174 | 3.3% |
| occasion (13) | 7,875 | 3.1% |
| rise (8) | 5,268 | 2.1% |
| denim wash (9) | 3,758 | 1.5% |
| **≥1 axis word** | **140,895** | **56.1%** |

Fabric coverage by category: bottoms 61.6%, shoes 61.1%, tops 56.7%,
outerwear 36.4%, bags 26.1%. Top fabric words: leather 32.0k, lace 15.4k,
cotton 15.3k, suede 10.1k, denim 8.8k. Precision spot-check (n=8, random):
all true descriptors ("silk blend", "leather sole", "flannel", "chiffon
maxi") — no false-positive class observed.

**Implications:** (1) T-107's Phase-A fabric labels can bootstrap from this
parse today — no CV dependency; (2) T-109's shoe-class head has 27.7k
labeled shoe items waiting; (3) the register/length/embellishment axes have
20k+ weak labels each. Recommend: intake text-parse ships with the fabric
lane; heads train on flywheel crops using these as weak supervision.
