/**
 * The first-principles rule set.
 *
 * Every rule is a pure function returning { score, text }. Text is the
 * user-facing "why" (tone-agnostic — the tone engine rewords it later).
 * A score of -Infinity is a hard disqualification.
 */
import {
  OCCASION_KEYS,
  occasionFamily,
  type ColorName,
  type FabricClass,
  type Fit,
  type Garment,
  type Occasion,
  type OccasionFamily,
  type PreferenceVector,
  type RecommendContext,
} from "@styleme/schema";
import { colorHarmony, reasonSentence, SLOT_MASS, type ItemColorScores } from "./color";
import { TUNABLES } from "./tunables";
import { coverageLength } from "./silhouette";
import { pairCoherence } from "./coherence";

export interface RuleScore {
  score: number;
  text: string;
  /** Present when the rule disqualifies on a personal never-mix pair. */
  neverMix?: [ColorName, ColorName];
}

export interface RuleCtx {
  context: RecommendContext;
  prefs: PreferenceVector;
  /** Does the wardrobe contain any neutral item? (relaxes 60-30-10) */
  wardrobeHasNeutral: boolean;
  /** T-319: true only on the least-bad fallback scoring pass. */
  leastBad?: boolean;
}

export type Rule = (items: Garment[], rc: RuleCtx) => RuleScore;

// ---------------------------------------------------------------------------
// Occasion bands: [min, max, center]
// ---------------------------------------------------------------------------

export const OCCASION_FAMILY_BANDS: Record<
  OccasionFamily,
  { min: number; max: number; center: number }
> = {
  office: { min: 3, max: 5, center: 4 },
  date: { min: 2, max: 4, center: 3 },
  party: { min: 2, max: 5, center: 3.5 },
  beach: { min: 1, max: 2, center: 1.5 },
  errands: { min: 1, max: 3, center: 2 },
  gym: { min: 1, max: 2, center: 1.5 },
  casual: { min: 1, max: 3, center: 2 },
};

/** T-167: every fine-grained occasion inherits its family's formality band. */
export const OCCASION_BANDS: Record<Occasion, { min: number; max: number; center: number }> =
  Object.fromEntries(
    OCCASION_KEYS.map((o) => [o, OCCASION_FAMILY_BANDS[occasionFamily(o)]]),
  ) as Record<Occasion, { min: number; max: number; center: number }>;

/** Human-readable occasion words for reason sentences ("work from home"). */
function occasionWords(occasion: Occasion): string {
  return occasion.replace(/-/g, " ");
}

/** Family phrase for notes that read "for the beach / the gym / …". */
function occasionNotePhrase(occasion: Occasion): string {
  const family = occasionFamily(occasion);
  if (family === "beach") return "the beach";
  if (family === "gym") return "the gym";
  if (family === "office") return "the office";
  if (family === "date") return "a date";
  if (family === "party") return "a party";
  if (family === "errands") return "errands";
  return "casual";
}

// ---------------------------------------------------------------------------
// 1. Completeness (hard)
// ---------------------------------------------------------------------------

export const completenessRule: Rule = (items) => {
  const slots = new Set(items.map((g) => g.attrs.slot));
  const hasDress = slots.has("dress");
  const hasTopBottom = slots.has("top") && slots.has("bottom");
  if (!hasDress && !hasTopBottom) {
    return { score: -Infinity, text: "Needs a top and bottom, or a dress." };
  }
  if (!slots.has("shoes")) {
    return { score: -Infinity, text: "Needs shoes to finish it." };
  }
  return { score: 0.2, text: "Every slot is covered." };
};

// ---------------------------------------------------------------------------
// 2. Color harmony (see color.ts)
// ---------------------------------------------------------------------------

export const colorRule: Rule = (items, rc) => {
  const slotByColor: Record<string, number> = {};
  const colors: ColorName[] = [];
  // T-112: aggregate measured colorimetry per color name (mass-weighted).
  const cim: Partial<Record<ColorName, ItemColorScores>> = {};
  for (const g of items) {
    const mass = SLOT_MASS[g.attrs.slot] ?? 0.5;
    for (const c of g.attrs.colors) {
      colors.push(c);
      slotByColor[c] = Math.max(slotByColor[c] ?? 0, mass);
    }
    const a = g.attrs;
    if (a.warmth == null && a.neutrality == null && a.vibrancy == null && a.valueScore == null) continue;
    const cur = (cim[a.colors[0]!] ??= {});
    for (const key of ["warmth", "neutrality", "vibrancy", "valueScore"] as const) {
      const v = a[key];
      if (v == null) continue;
      cur[key] = cur[key] == null ? v : ((cur[key] as number) + v) / 2;
    }
  }
  const neverMix = rc.prefs.neverMix.map(
    (p) => [p.colorA, p.colorB] as [ColorName, ColorName],
  );
  const res = colorHarmony(colors, slotByColor, neverMix, rc.wardrobeHasNeutral, rc.context.occasion, cim);
  // T-097 sparse-wardrobe fix: loud complementary pairs are strong penalties
  // inside colorHarmony, never -Infinity here (only user neverMix disqualifies).
  return { score: res.score, text: res.text, neverMix: res.neverMixViolation ?? undefined };
};

// ---------------------------------------------------------------------------
// 3. Formality match
// ---------------------------------------------------------------------------

/** Light mood read on the formality center (context.mood, consumed here). */
const MOOD_FORMALITY_NUDGE: Record<string, number> = {
  high: 0.25,
  focused: 0.15,
  chill: -0.25,
  tired: -0.15,
  none: 0,
};

export const formalityRule: Rule = (items, rc) => {
  const band = OCCASION_BANDS[rc.context.occasion];
  const family = occasionFamily(rc.context.occasion);
  const words = occasionWords(rc.context.occasion);
  // Blend occasion center with the user's learned center of gravity, plus a
  // light mood nudge — "focused" dresses up a touch, "chill" dresses down.
  const center =
    0.7 * band.center +
    0.3 * rc.prefs.formalityCenter +
    (MOOD_FORMALITY_NUDGE[rc.context.mood] ?? 0);
  // Weighted average: an accessory (mass 0.3) must influence the outfit's
  // formality read by 0.3, not dilute the average by a full seat — the
  // unweighted mean let attachments launder a sloppy outfit's deviation.
  let dev = 0;
  let wSum = 0;
  let over2 = 0;
  let dev2 = 0;
  for (const g of items) {
    const w = g.attrs.slot === "shoes" ? 0.8 : g.attrs.slot === "accessory" ? 0.3 : 1;
    const d = Math.abs(g.attrs.formality - center);
    dev += d * w;
    wSum += w;
    if (d > 2) over2++;
    // T-078 F7: the "deliberate twist" bonus belongs to core pieces only —
    // an off-band accessory (weight 0.3) must not earn it.
    if (d === 2 && w >= 0.8) dev2++;
  }
  const avgDev = wSum > 0 ? dev / wSum : 0;
  let score: number;
  if (over2 > 0) score = -0.3;
  else if (avgDev <= 0.25) score = 1.0;
  else if (avgDev <= 0.75) score = 0.5;
  else if (avgDev <= 1.25) score = 0;
  else score = -0.2;

  // T-083 (T-078 F4 remainder): sneakers with a 4+ formality bottom at the
  // OFFICE. The weighted mean launders this pair chasm (bottom 4 + sneakers
  // 1 + shirt 3 reads near-band), and the "deliberate twist" bonus rewarded
  // it. Office-scoped — date/party keep the deliberate-contrast reading
  // (Anay's own thumbs flagged color clashes, not sneaker mixes there), and
  // the uniqueness sim showed broader scopes herd dressy-day top-1s. −0.1
  // sits inside the demonstrated-safe penalty band (T-086 ceiling 0.4 →
  // uniqueness fail); the hard gate already lost at 12:40 (7-8 top-1s).
  const shoes = items.find((g) => g.attrs.slot === "shoes");
  const bottom = items.find((g) => g.attrs.slot === "bottom");
  const chasm =
    family === "office" &&
    !!shoes &&
    !!bottom &&
    shoes.attrs.formality <= 1 &&
    bottom.attrs.formality >= 4;
  if (chasm) {
    // penalty removed (0) — gate-safe under T-086; the twist guard is the fix
  }

  // T-097 F-N2: a two-step shoe-body formality drop reads off at date
  // (batch-02 #26 borderline) — soft penalty, not candidate rejection.
  if (family === "date" && shoes) {
    const bodyItems = items.filter(
      (g) => g.attrs.slot === "top" || g.attrs.slot === "bottom" || g.attrs.slot === "dress",
    );
    const bAvg =
      bodyItems.length > 0
        ? bodyItems.reduce((sum, g) => sum + g.attrs.formality, 0) / bodyItems.length
        : 0;
    if (bodyItems.length > 0 && shoes.attrs.formality - bAvg >= 1.5) {
      score -= 0.4;
    }
  }

  // T-097 sparse-wardrobe fix: occasion formality floors/ceilings are strong
  // penalties, not hard candidate rejections — a sparse wardrobe still gets
  // its least-bad outfit ranked down instead of a silent empty screen.
  const taste = occasionTastePenalty(
    items,
    rc.context.occasion,
    rc.context.weather.tempC,
    rc.leastBad,
    rc.context.weather.isRaining,
  );
  score -= taste.penalty;
  const tasteNote = taste.notes.length > 0 ? ` ${taste.notes[0]}.` : "";

  // Smart-casual mix: exactly one deliberate off-band piece, rest clean —
  // the chasm pair is a mismatch, never the rewarded twist.
  if (dev2 === 1 && over2 === 0 && avgDev <= 1.0 && !chasm) {
    score += TUNABLES.twistBonus;
    return {
      score,
      text: `One deliberate twist keeps the ${words} look interesting.${tasteNote}`,
    };
  }
  if (chasm) {
    return {
      score,
      text: `Sneakers with dress trousers read as a mismatch for ${words}.${tasteNote}`,
    };
  }
  if (avgDev <= 0.75) return { score, text: `The formality sits right for ${words}.${tasteNote}` };
  return { score, text: `The formality leans away from ${words}.${tasteNote}` };
};

// ---------------------------------------------------------------------------
// 4. Silhouette balance (top vs bottom fits)
// ---------------------------------------------------------------------------

// T-166: expanded fit vocabulary maps onto the same slim→oversized axis;
// legacy four keys keep their exact values.
const FIT_ORDER: Record<Fit, number> = {
  "skin-tight": -1,
  slim: 0,
  tailored: 0.5,
  regular: 1,
  relaxed: 2,
  "wide-leg": 2,
  loose: 2.5,
  boxy: 3,
  oversized: 3,
  baggy: 3.5,
};

const SILHOUETTE_SCORE: Record<string, number> = {
  "slim|slim": 0.1,
  "slim|regular": 0.4,
  "regular|slim": 0.4,
  "regular|regular": 0.4,
  "slim|relaxed": 0.6,
  "relaxed|slim": 0.6,
  "regular|relaxed": 0.5,
  "relaxed|regular": 0.5,
  "slim|oversized": 0.7,
  "oversized|slim": 0.7,
  "relaxed|oversized": -0.1,
  "oversized|relaxed": -0.1,
  "oversized|oversized": -0.4,
};

export const silhouetteRule: Rule = (items, rc) => {
  const top = items.find((g) => g.attrs.slot === "top");
  const bottom = items.find((g) => g.attrs.slot === "bottom");
  if (!top || !bottom) {
    // Dress-led outfit: no pairing decision.
    return {
      score: items.some((g) => g.attrs.slot === "dress") ? 0.3 : 0,
      text: "One piece carries the whole silhouette.",
    };
  }
  const key = `${top.attrs.fit}|${bottom.attrs.fit}`;
  let s = SILHOUETTE_SCORE[key] ?? 0;
  if (key === "slim|slim") {
    // slim+slim is intentional for office/gym, loose elsewhere.
    s = occasionFamily(rc.context.occasion) === "office" || occasionFamily(rc.context.occasion) === "gym" ? 0.3 : 0.0;
  }
  const text =
    top.attrs.fit === bottom.attrs.fit
      ? `The ${top.attrs.fit} top and ${bottom.attrs.fit} bottom match cuts.`
      : `A ${top.attrs.fit} top balances the ${bottom.attrs.fit} bottom.`;
  return { score: s, text };
};

// ---------------------------------------------------------------------------
// 5. Pattern discipline
// ---------------------------------------------------------------------------

export const patternRule: Rule = (items, rc) => {
  const dominant = items.filter((g) => g.attrs.pattern !== "solid" && (SLOT_MASS[g.attrs.slot] ?? 0) >= 0.6);
  if (dominant.length === 0) return { score: 0.2, text: "A clean, solid palette." };
  if (dominant.length === 1) {
    const piece = dominant[0]!;
    const what = piece.attrs.subtype ?? piece.attrs.pattern;
    return { score: 0.5, text: `One statement piece — the ${what}.` };
  }
  // Two+ patterned items: they must share a base color.
  const pa = dominant[0]!;
  let shared = false;
  for (const other of dominant.slice(1)) {
    if (other.attrs.colors.some((c) => pa.attrs.colors.includes(c))) shared = true;
  }
  let s = shared ? 0.1 : -0.3;
  s += 0.2 * rc.prefs.patternMixing; // personal tolerance
  if (dominant.length > 2) s -= 0.3;
  return {
    score: s,
    text: shared ? "The patterns share a base color." : "The patterns are fighting each other.",
  };
};

// ---------------------------------------------------------------------------
// 5.5 Statement mass (T-150, D17)
// ---------------------------------------------------------------------------

/** Occasions where a big bright accessory reads loud. */
const STATEMENT_QUIET: ReadonlySet<OccasionFamily> = new Set(["office", "errands", "gym", "casual"]);

/**
 * T-150: accessory statement mass — measured cutout area × chroma. One rule
 * for the whole dimension: quiet occasions penalize loud statements on a
 * curve (never a gate), party rewards them, date/beach stay neutral. Absent
 * `statement` (legacy items, non-accessories) = silent no-op. Orthogonal to
 * `accentPop` (that scores complementary hue *pairs* inside colorHarmony;
 * this scores one accessory's visual mass against the occasion).
 */
export const statementRule: Rule = (items, rc) => {
  const st = Math.max(
    0,
    ...items.map((g) => (g.attrs.slot === "accessory" ? g.attrs.statement ?? 0 : 0)),
  );
  if (st < 0.05) return { score: 0, text: "" };
  const family = occasionFamily(rc.context.occasion);
  if (family === "party") {
    // Evening nuance: the statement piece IS the point at a party.
    const score = Math.round(TUNABLES.statementEvening * st * 1000) / 1000;
    return { score, text: st >= 0.5 ? "The statement piece carries the party look." : "" };
  }
  if (STATEMENT_QUIET.has(family) && st > 0.5) {
    // Curve, not gate: scales with how far past the quiet threshold it reads.
    const score = -Math.round(TUNABLES.statementLoud * ((st - 0.5) / 0.5) * 1000) / 1000;
    return { score, text: "A big bright piece reads loud for this." };
  }
  return { score: 0, text: "" };
};

/**
 * T-298: rain × open footwear — sandals and heels in rain have no
 * weather protection. Returns a per-shoe penalty (already weighted):
 * cold-rain (<24°) 0.35 per open shoe, hot-rain (≥24°) 0.15 (sandals
 * in a warm drizzle are less wrong than heels in a cold downpour).
 * Boots, sneakers, and other closed shoes are fine.
 */
export function rainShoeMismatch(items: Garment[], isRaining: boolean, tempC?: number): number {
  if (!isRaining) return 0;
  let n = 0;
  let hasOpen = false;
  for (const g of items) {
    if (g.attrs.slot !== "shoes") continue;
    const subtype = (g.attrs.subtype ?? "").toLowerCase();
    const isSandals = subtype === "sandals" || subtype === "sandal";
    const isHeels = subtype === "heels" || subtype === "heel";
    if (!isSandals && !isHeels) continue;
    hasOpen = true;
    n++;
  }
  if (!hasOpen) return 0;
  // Rain-shoe penalty is context-aware: cold rain reads worse than warm.
  const per = tempC !== undefined && tempC >= 24 ? 0.15 : 0.35;
  return Math.min(n * per, 0.7);
}

/**
 * T-350 F-W2 (batch-11 rows 35/57/90): open shoes in rain are never a clean
 * preferred pick — temperature softens the least-bad WEIGHT (rainShoeMismatch
 * keeps 0.15 hot-rain), not the gate. Anay verdict: rain footwear fires at
 * any temp; T-298's ≥24° softness let rainy-day 24° sandals stay clean.
 */
export function hasOpenRainShoes(items: Garment[], isRaining: boolean): boolean {
  if (!isRaining) return false;
  return items.some((g) => {
    if (g.attrs.slot !== "shoes") return false;
    const subtype = (g.attrs.subtype ?? "").toLowerCase();
    return (
      subtype === "sandals" || subtype === "sandal" || subtype === "heels" || subtype === "heel"
    );
  });
}

// ---------------------------------------------------------------------------
// 6. Weather fit
// ---------------------------------------------------------------------------

/**
 * T-107: fine fabric refines the material weight read. The GLCM fabric
 * classifier (see fabric.ts) reads texture the 3-way prompt `material` axis
 * cannot; when confident, its class maps onto the weight axis the
 * temperature bands below already speak. Confusable class pairs share weight
 * groups (leather↔suede, silk↔chiffon), so a wrong-but-confident read still
 * lands in the right weight band. Below the floor or absent = legacy behavior
 * (the T-116 pins pin exactly that path).
 */
const FABRIC_WEIGHT: Partial<Record<FabricClass, Garment["attrs"]["material"]>> = {
  wool: "heavy",
  leather: "heavy",
  suede: "heavy",
  denim: "heavy",
  canvas: "heavy",
  velvet: "heavy",
  cotton: "medium",
  knit: "medium",
  silk: "light",
  chiffon: "light",
  linen: "light",
  lace: "light",
};
const FABRIC_WEIGHT_MIN_CONF = 0.6;

/**
 * T-226 (batch-05): confident fabric classes that read warm/heavy at summer
 * heat. `knit` maps to medium on the thermal-weight axis above, but judges
 * consistently called knit sweaters/scarves wrong at 26–32°; cotton stays
 * neutral and the light classes (linen/silk/chiffon/lace) are never damped.
 */
const HEAT_HEAVY_FABRICS: ReadonlySet<FabricClass> = new Set<FabricClass>([
  "wool",
  "velvet",
  "knit",
  "leather",
  "suede",
  "denim",
]);

/**
 * T-229 F-P2: warm-season fabrics at cold temps — the inverse of
 * heatFabricMismatch. Linen/chiffon/canvas are summer materials; sandals
 * in any fabric are warm-weather footwear. Below ~12° these read as a
 * cold-weather mismatch the same way wool at 30° reads as a heat mismatch.
 */
const COLD_LIGHT_FABRICS: ReadonlySet<FabricClass> = new Set<FabricClass>([
  "linen",
  "chiffon",
  "canvas",
]);

/**
 * T-226: number of confident warm/heavy-fabric pieces that read wrong at
 * summer heat (≥26°). Accessory leather/suede/denim reads (belt, bag,
 * gloves) are tolerated — small trim pieces don't make an outfit hot —
 * while knit/wool/velvet accessories (scarf) count. `__none__` and
 * sub-floor reads are ignored.
 */
export function heatFabricMismatch(items: Garment[], tempC?: number): number {
  if (tempC === undefined || tempC < 24) return 0;
  let n = 0;
  let wool = 0;
  for (const g of items) {
    const f = g.attrs.fabric;
    if (!f || f.confidence < FABRIC_WEIGHT_MIN_CONF) continue;
    if (!HEAT_HEAVY_FABRICS.has(f.class)) continue;
    if (
      g.attrs.slot === "accessory" &&
      f.class !== "knit" &&
      f.class !== "wool" &&
      f.class !== "velvet"
    ) {
      continue;
    }
    // Leather/suede sandals are hot-weather footwear, not heavy boots.
    const subtype = (g.attrs.subtype ?? "").toLowerCase();
    if (
      g.attrs.slot === "shoes" &&
      (f.class === "leather" || f.class === "suede") &&
      (subtype === "sandals" || subtype === "sandal")
    ) {
      continue;
    }
    n++;
    if (f.class === "wool") wool++;
  }
  // T-303 (batch-06 F-Q6): 24–25° band — double wool (wool sweater + wool
  // trousers, e.g. with boots at 24° work, row 44) reads as a cold-snap
  // stack, not clean warm-weather wear. Narrow by design: a single heavy
  // piece or a knit+wool mix stays clean so the band doesn't over-gate
  // borderline 24° office looks; ≥26° keeps the original per-piece count.
  if (tempC < 26) return wool >= 2 ? n : 0;
  return n;
}

/**
 * T-229 F-P2: summer fabrics at cold temps — the inverse of the heat
 * mismatch. Warm-season fabrics (linen/chiffon/canvas) + sandals in any
 * fabric read as a cold-weather gap below ~12°. Mirrors
 * heatFabricMismatch's architecture: returns the raw count — the
 * weatherRule consumer applies weight + cap.
 */
export function coldFabricMismatch(items: Garment[], tempC?: number): number {
  if (tempC === undefined || tempC >= 12) return 0;
  let n = 0;
  for (const g of items) {
    const subtype = (g.attrs.subtype ?? "").toLowerCase();
    const isSandals =
      g.attrs.slot === "shoes" && (subtype === "sandals" || subtype === "sandal");
    const f = g.attrs.fabric;
    if (!f || f.confidence < FABRIC_WEIGHT_MIN_CONF) {
      // Zero-shot path: sandals at cold are inherently warm-weather footwear —
      // count regardless of the material axis (Rei re-rate finding: the
      // material read measures fabric weight, not coverage; a leather sandal
      // reads "medium" but is still a sandal at 10°).
      if (isSandals) {
        n++;
      }
      continue;
    }
    const coldLight = COLD_LIGHT_FABRICS.has(f.class);
    if (!coldLight && !isSandals) continue;
    // Body/shoes only — a warm hat isn't the gap signal.
    if (g.attrs.slot === "accessory") continue;
    n++;
  }
  return n;
}

/**
 * T-305 (batch-06 F-Q1): rain × delicate fabrics — confident velvet/silk
 * body pieces get ruined in rain (Anay rows 66–68: double velvet/silk at
 * 10° rain). Counts raw pieces; weatherRule applies the weight/cap and
 * tasteCompatible routes to the least-bad pool with the honest note.
 */
const RAIN_DELICATE_FABRICS: ReadonlySet<FabricClass> = new Set<FabricClass>([
  "velvet",
  "silk",
]);
export function rainFabricMismatch(items: Garment[], isRaining: boolean): number {
  if (!isRaining) return 0;
  let n = 0;
  for (const g of items) {
    if (g.attrs.slot !== "top" && g.attrs.slot !== "bottom" && g.attrs.slot !== "dress") continue;
    const f = g.attrs.fabric;
    if (!f || f.confidence < FABRIC_WEIGHT_MIN_CONF) continue;
    if (!RAIN_DELICATE_FABRICS.has(f.class)) continue;
    n++;
  }
  return n;
}

/** T-299 (batch-06 judge family): highest temp at which bare-leg coverage
 * is a cold-weather gap. */
export const COLD_SHORTS_MAX_TEMP = 15;
/** T-299 (batch-06 judge family): rain multiplier on the cold×shorts
 * per-piece penalty. */
export const COLD_SHORTS_RAIN_FACTOR = 1.5;

/**
 * T-299 (batch-06 judge family): skin exposure at cold — the axis
 * coldFabricMismatch cannot see. The fabric read measures the material
 * (denim reads "medium"), but shorts are a coverage gap: bare legs at 10°
 * are a cold-weather mismatch whether or not the denim is warm. Counts
 * bottoms whose subtype is "shorts" below COLD_SHORTS_MAX_TEMP — rain or
 * no rain; rain amplifies via COLD_SHORTS_RAIN_FACTOR at the consumer.
 * Warm/hot contexts stay allowed (the threshold, not a note). Untyped
 * bottoms (no subtype) are never guessed.
 */
export function coldShortsMismatch(items: Garment[], tempC?: number): number {
  if (tempC === undefined || tempC >= COLD_SHORTS_MAX_TEMP) return 0;
  let n = 0;
  for (const g of items) {
    if (g.attrs.slot !== "bottom") continue;
    if ((g.attrs.subtype ?? "").toLowerCase() === "shorts") n++;
  }
  return n;
}

/** T-317 (batch-06 F-S2): rain widens the shorts gap to ~20° — an 18° rainy
 * brunch with denim shorts (Anay row 25) is still bare legs in the wet. */
export const RAIN_SHORTS_MAX_TEMP = 20;

/**
 * T-317: shorts in the 15–20° rain band. coldShortsMismatch keeps the cold
 * axis (<15°, rain or dry); this handles the warm-ish rain band where cold
 * does not apply but rain still makes bare legs wrong. Dry 15°+ stays clean.
 */
export function rainShortsMismatch(
  items: Garment[],
  isRaining: boolean,
  tempC?: number,
): number {
  if (!isRaining || tempC === undefined) return 0;
  if (tempC < COLD_SHORTS_MAX_TEMP || tempC >= RAIN_SHORTS_MAX_TEMP) return 0;
  let n = 0;
  for (const g of items) {
    if (g.attrs.slot !== "bottom") continue;
    if ((g.attrs.subtype ?? "").toLowerCase() === "shorts") n++;
  }
  return n;
}

/**
 * T-305 (batch-06 F-Q1): canvas sneakers in rain — fabric sneakers soak
 * (Anay rows 13/14/35/46/51 where leather boots were available). Confident
 * canvas on sneakers/running shoes only; leather/waterproof shoes and
 * legacy fabric-less sneakers no-op (sparse row 77 probe unaffected).
 */
export function rainCanvasSneakerMismatch(items: Garment[], isRaining: boolean): boolean {
  if (!isRaining) return false;
  for (const g of items) {
    if (g.attrs.slot !== "shoes") continue;
    const subtype = (g.attrs.subtype ?? "").toLowerCase();
    if (subtype !== "sneakers" && subtype !== "running shoes") continue;
    const f = g.attrs.fabric;
    if (!f || f.confidence < FABRIC_WEIGHT_MIN_CONF) continue;
    if (f.class === "canvas") return true;
  }
  return false;
}

/** T-322 (batch-08 F-T1): cool-rain outerwear band — a cool rainy day
 * with no jacket is not a clean pick; hot rain (≥19°) stays soft per T-298.
 * T-360 F-Y3 (mega row 109 + borderlines 92/99/119/120/141/153): band
 * widened to include 18° and body fabric no longer narrows the gate — any
 * cool-rain outfit without an outerwear layer fails preferred. */
export const RAIN_OUTERWEAR_MIN_TEMP = 10;
export const RAIN_OUTERWEAR_MAX_TEMP = 19;

/** T-322/T-360 (batch-08 F-T1, mega F-Y3): cool rain (10–18°) without an
 * outerwear layer is not a clean pick — linen/chiffon dresses (rows 48/56/
 * 57), knit+cotton rainy-day 10° (mega 109), cotton/chiffon/lace/tank at
 * 16–18° (mega borderlines 92/99/119/120/141/153). Warm rain (≥19°) stays
 * soft; dry and jacketed looks stay clean. */
export function rainMissingOuterwear(
  items: Garment[],
  isRaining: boolean,
  tempC?: number,
): boolean {
  if (!isRaining || tempC === undefined) return false;
  if (tempC < RAIN_OUTERWEAR_MIN_TEMP || tempC >= RAIN_OUTERWEAR_MAX_TEMP) return false;
  return !items.some((g) => g.attrs.slot === "outerwear");
}

/** Effective thermal weight: confident fabric read wins over the prompt axis. */
function effectiveMaterial(g: Garment): Garment["attrs"]["material"] {
  const f = g.attrs.fabric;
  if (f && f.confidence >= FABRIC_WEIGHT_MIN_CONF) {
    const w = FABRIC_WEIGHT[f.class];
    if (w) return w;
  }
  return g.attrs.material;
}

export const weatherRule: Rule = (items, rc) => {
  const { tempC, isRaining } = rc.context.weather;
  let s = 0;
  const notes: string[] = [];
  const hasOuter = items.some((g) => g.attrs.slot === "outerwear");
  const materials = items.map((g) => effectiveMaterial(g));

  // T-084 F-O1 (consensus redesign): heat×formality penalties — heavy
  // enough to sink below clean alternatives, soft enough that "shouldn't
  // recommend" stays a ranking statement, not existence.
  const heat = heatFormalityPenalty(items, tempC, rc.context.occasion);
  s -= heat.penalty;
  notes.push(...heat.notes);

  // T-226 (batch-05 consensus): fabric weighting must bite from 26° up and
  // stack across a wool+leather+knit cold-snap look at 30°. Per-piece penalty
  // capped per outfit; cold branches (<26°) are untouched so heavy layers
  // keep their warmth value. `__none__` and sub-floor reads are ignored.
  const warmFabric = heatFabricMismatch(items, tempC);
  if (warmFabric > 0) {
    s -= Math.min(TUNABLES.heatFabricMax, TUNABLES.heatFabric * warmFabric);
    notes.push("heavy fabrics for the heat");
  }

  // T-229 F-P2: summer fabrics at cold — the inverse mismatch.
  const coldFabric = coldFabricMismatch(items, tempC);
  if (coldFabric > 0) {
    s -= Math.min(TUNABLES.coldFabricMax, TUNABLES.coldFabric * coldFabric);
    notes.push("summer fabrics for the cold");
  }
  // T-358 F-Y1: white/cream heels are a summer shoe family at cold temps.
  if (coldWhiteHeelsMismatch(items, tempC)) {
    s -= 1.2;
    notes.push("white heels are for warmer weather");
  }

  // T-299 (batch-06 judge family): skin exposure at cold — shorts below
  // 15°, rain amplifies. coldFabricMismatch only sees the material axis;
  // denim shorts read "medium" and sail through.
  const coldShorts = coldShortsMismatch(items, tempC);
  if (coldShorts > 0) {
    const per = isRaining ? TUNABLES.coldShorts * COLD_SHORTS_RAIN_FACTOR : TUNABLES.coldShorts;
    s -= Math.min(TUNABLES.coldShortsMax, per * coldShorts);
    notes.push("shorts in the cold");
  } else {
    // T-317 (batch-06 F-S2): 15–20° rain still makes shorts a wet-legs miss.
    const rainShorts = rainShortsMismatch(items, isRaining, tempC);
    if (rainShorts > 0) {
      const per = TUNABLES.coldShorts * COLD_SHORTS_RAIN_FACTOR;
      s -= Math.min(TUNABLES.coldShortsMax, per * rainShorts);
      notes.push("shorts leave your legs exposed");
    }
  }

  if (tempC < 5) {
    if (hasOuter) {
      s += 0.5;
      notes.push("layered for the cold");
    } else {
      s -= 0.8;
      notes.push("no outerwear in freezing weather");
    }
    if (materials.includes("light") && !hasOuter) s -= 0.2;
  } else if (tempC < 13) {
    if (hasOuter) {
      s += 0.25;
      notes.push("outerwear on standby");
    } else if (materials.includes("medium") || materials.includes("heavy")) {
      s += 0.15;
      notes.push("fabrics warm enough for the day");
    } else {
      s -= 0.15;
      notes.push("you might run cold");
    }
  } else if (tempC < 19) {
    if (hasOuter) {
      s += 0.1;
      notes.push("a light layer is on hand");
    } else {
      s += 0.1;
    }
  } else if (tempC < 27) {
    if (hasOuter) {
      s -= 0.1;
      notes.push("outerwear probably not needed");
    } else {
      s += 0.2;
      notes.push("the temperature is just right");
    }
  } else {
    if (materials.every((m) => m === "light")) {
      s += 0.3;
      notes.push("breathable fabrics for the heat");
    } else if (materials.includes("heavy")) {
      s -= 0.4;
      notes.push("heavy fabric for a hot day");
    } else {
      s += 0.1;
    }
    // T-153 D15 wash seasonality: within the denim class the fabric head
    // cannot see, a light wash reads summer-appropriate — partial relief of
    // the heavy read, never an extra penalty (dark wash keeps the fabric
    // head's own call: no double-count). T-159: gate on the class too — a
    // stale attrs.denim (surviving a fabric correction or re-scan) must not
    // fire on a non-denim item (mirrors the tagger's same-gate policy).
    const lightWashDenim = items.some(
      (g) =>
        g.attrs.denim?.wash === "light" &&
        g.attrs.fabric?.class === "denim" &&
        (g.attrs.fabric?.confidence ?? 0) >= FABRIC_WEIGHT_MIN_CONF,
    );
    if (lightWashDenim) {
      s += 0.15;
      notes.push("light-wash denim for the heat");
    }
    // T-084 F-O5 (Anay batch-01 #19/#21): an autumn palette at summer
    // heat reads wrong even when formality fits — damp via the shared
    // AUTUMN_FAMILY const (Wren: single export for all conflict work).
    const autumnal = items.filter((g) =>
      g.attrs.colors.some((c) => (AUTUMN_FAMILY as readonly string[]).includes(c)),
    ).length;
    // T-090 F-O5 extension: rust/brown/tan anchored with 2+ dark neutrals
    // (e.g. #19 rust top + grey bottom + black accessory) also reads heavy
    // at 30° even when only one AUTUMN_FAMILY colour is present.
    const heavyWarm = items.filter((g) =>
      g.attrs.colors.some((c) => c === "rust" || c === "brown" || c === "tan"),
    ).length;
    const darkNeutral = items.filter((g) =>
      g.attrs.colors.some((c) => c === "black" || c === "grey" || c === "navy"),
    ).length;
    const beachHeat = occasionFamily(rc.context.occasion) === "beach";
    if (autumnal >= 2 || (beachHeat && heavyWarm >= 1 && darkNeutral >= 2)) {
      s -= TUNABLES.autumnDamp;
      if (beachHeat && heavyWarm >= 1 && darkNeutral >= 2) s -= 0.5;
      notes.push("an autumn palette at summer heat");
    }
  }

  // T-148 D8 coverage/length consumer (legacy no-op when silhouette absent):
  // long/covered body pieces read wrong in heat and at beach/gym; cropped
  // pieces read wrong in the cold.
  const bodyReads = items
    .filter((g) => g.attrs.slot === "top" || g.attrs.slot === "bottom" || g.attrs.slot === "dress")
    .map((g) => ({ slot: g.attrs.slot, read: coverageLength(g.attrs) }))
    .filter((x): x is { slot: Garment["attrs"]["slot"]; read: NonNullable<ReturnType<typeof coverageLength>> } => x.read !== null);
  const longBody = bodyReads.filter((x) => x.read.band === "long").length;
  const croppedBody = bodyReads.filter((x) => x.read.band === "cropped").length;
  if (tempC >= 26 && longBody > 0) {
    s -= 0.25;
    notes.push("long or covered pieces in the heat");
  }
  if (
    (occasionFamily(rc.context.occasion) === "beach" || occasionFamily(rc.context.occasion) === "gym") &&
    longBody > 0 &&
    tempC < 26
  ) {
    s -= 0.2;
    notes.push(`long or covered pieces for ${occasionNotePhrase(rc.context.occasion)}`);
  }
  if (tempC < 13 && croppedBody > 0) {
    s -= 0.15;
    notes.push("cropped pieces in the cold");
  }

  if (isRaining && !hasOuter) {
    // T-322/T-360 (F-T1/F-Y3): cool rain (10–18°) with no jacket is a
    // stronger miss; base no-cover penalty + note unchanged (T-310 rain-once).
    const coolRain =
      tempC >= RAIN_OUTERWEAR_MIN_TEMP && tempC < RAIN_OUTERWEAR_MAX_TEMP;
    s -= 0.3 + (coolRain ? 0.35 : 0);
    notes.push("no cover for the rain");
  } else if (isRaining && hasOuter) {
    s += 0.2;
    notes.push("covered for the rain");
  }

  // T-298: rain × open footwear — sandals and heels in rain have no
  // weather-appropriate shoe. Boots and closed shoes are the rain footwear.
  // Softer at ≥24° (hot-rain sandals are less wrong than cold-rain heels).
  const rainShoes = rainShoeMismatch(items, isRaining, tempC);
  if (rainShoes > 0) {
    // T-335 F-U5 (batch-09 row 71): open shoes in rain at the office are a
    // professional-context miss even at ≥24° hot rain; floor the penalty
    // there (casual/beach keep T-298 hot-rain softness). Same note.
    const officeRain = occasionFamily(rc.context.occasion) === "office";
    s -= officeRain ? Math.max(rainShoes, 0.45) : rainShoes;
    notes.push("open shoes");
  }
  // T-300: sweater/knit + open sandals is a season mix (least-bad coherence;
  // ranks boots/sneakers above sandals and names the mismatch honestly).
  if (sweaterSandalsMix(items)) {
    s -= 1.2;
    notes.push("a sweater with sandals mixes seasons");
  }

  // T-305 (batch-06 F-Q1): rain × delicate fabrics + canvas sneakers.
  const rainFabric = rainFabricMismatch(items, isRaining);
  if (rainFabric > 0) {
    s -= Math.min(0.9, 0.45 * rainFabric);
    notes.push("velvet and silk don't belong");
  }
  if (rainCanvasSneakerMismatch(items, isRaining)) {
    s -= 0.6;
    notes.push("canvas sneakers soak");
  }

  return { score: s, text: reasonSentence(notes, "Dressed for the weather.") };
};

// ---------------------------------------------------------------------------
// 7. Rotation & recency
// ---------------------------------------------------------------------------

const COOLDOWN_HOURS: Record<string, number> = {
  top: 48,
  bottom: 48,
  dress: 72,
  outerwear: 96,
  shoes: 48,
  accessory: 24,
};

export const rotationRule: Rule = (items, rc) => {
  const now = rc.context.now;
  let s = 0;
  const notes: string[] = [];
  let inCooldown = 0;
  for (const g of items) {
    if (g.lastWornAt == null) continue;
    const cooldownMs = (COOLDOWN_HOURS[g.attrs.slot] ?? 48) * 3600_000;
    if (now - g.lastWornAt < cooldownMs) inCooldown++;
  }
  if (inCooldown > 0) {
    s -= 0.5 * inCooldown;
    notes.push(
      inCooldown === 1
        ? "one piece was worn recently and is still resting"
        : `${inCooldown} pieces were worn recently and are still resting`,
    );
  } else {
    s += 0.3;
    notes.push("fresh rotation — nothing here was worn recently");
  }
  return { score: s, text: reasonSentence(notes, "Fresh rotation.") };
};

// ---------------------------------------------------------------------------
// 8. Preference alignment (learned vector — reweight, never hard-filter)
// ---------------------------------------------------------------------------

export const preferenceRule: Rule = (items, rc) => {
  const { colors, patterns, fits, n } = rc.prefs;
  const confidence = Math.min(1, n / 10); // full weight after 10 pick events
  if (n === 0) return { score: 0, text: "Still learning your taste." };

  let a = 0;
  for (const g of items) {
    for (const c of g.attrs.colors) a += (colors[c] ?? 0) * 0.5;
    a += patterns[g.attrs.pattern] ?? 0;
    a += fits[g.attrs.fit] ?? 0;
  }
  const s = 0.4 * a * confidence;
  const text =
    a > 0.2
      ? "This leans toward what you already love."
      : a < -0.2
        ? "This nudges past your usual palette."
        : "This sits close to your usual picks.";
  return { score: s, text };
};

// ---------------------------------------------------------------------------
// 8b. Footwear compatibility (T-079): a smart shoe never pairs with athletic
// bottoms, and a formality chasm (4+ vs 1) is never recommended — Anay:
// "if a shoe doesn't go with an outfit we should not recommend it."
// ---------------------------------------------------------------------------

const SMART_SHOE_SUBTYPES = new Set(["dress shoes", "heels", "loafers", "oxfords"]);
const ATHLETIC_BOTTOM_SUBTYPES = new Set(["shorts", "joggers", "sweatpants"]);

export function shoeBottomCompatible(items: Garment[]): boolean {
  const shoes = items.find((g) => g.attrs.slot === "shoes");
  const bottom = items.find((g) => g.attrs.slot === "bottom");
  if (!shoes || !bottom) return true;
  const smartShoe = shoes.attrs.subtype
    ? SMART_SHOE_SUBTYPES.has(shoes.attrs.subtype)
    : shoes.attrs.formality >= 4;
  const athleticBottom = bottom.attrs.subtype
    ? ATHLETIC_BOTTOM_SUBTYPES.has(bottom.attrs.subtype)
    : bottom.attrs.formality <= 1;
  if (smartShoe && athleticBottom) return false;
  if (shoes.attrs.formality >= 4 && bottom.attrs.formality <= 1) return false;
  return true;
}

// ---------------------------------------------------------------------------
// 8c. Occasion band gate (T-078): the weighted outfit formality must sit
// inside the occasion band (±0.5 tolerance), and gym/beach never recommend a
// formal dress. T-081 batch-01 showed black shift dresses at gym/beach and
// street tees at office — soft penalties alone still emitted them.
// ---------------------------------------------------------------------------

/**
 * T-102 F-B1: true impossibilities that even the least-bad fallback must
 * never recommend — gym dress ban, formal beach dress ban, smart shoes at
 * gym/beach. Fallback relaxes only band + taste preferences.
 */
/**
 * T-351 F-W4: pink+green loud complementary clash is a true hard ban in the
 * least-bad fallback pass — a clashing fallback is never emitted (T-102 F-B1
 * hard-ban precedent: empty beats incoherent). Normal/preferred pass keeps
 * the party color-play exception and the T-231 behavior untouched.
 */
export function hardLeastBadBan(items: Garment[]): boolean {
  return hasColorPair(items, "pink", "green");
}

export function hardOccasionBan(items: Garment[], occasion: Occasion): boolean {
  const family = occasionFamily(occasion);
  let dressFormality: number | null = null;
  for (const g of items) {
    if (g.attrs.slot === "dress") dressFormality = g.attrs.formality;
  }
  if (family === "gym" && dressFormality !== null) return true;
  if (family === "beach" && dressFormality !== null && dressFormality > 2) return true;
  // T-078 F4: smart shoes never belong at gym/beach, regardless of the
  // outfit's average formality (dress shoes + shorts + tee averaged in-band).
  if (family === "gym" || family === "beach") {
    const shoes = items.find((g) => g.attrs.slot === "shoes");
    if (shoes) {
      const smart = shoes.attrs.subtype
        ? SMART_SHOE_SUBTYPES.has(shoes.attrs.subtype)
        : shoes.attrs.formality >= 4;
      if (smart) return true;
    }
  }
  return false;
}

export function occasionCompatible(items: Garment[], occasion: Occasion, tempC?: number): boolean {
  const band = OCCASION_BANDS[occasion];
  let sum = 0;
  let wSum = 0;
  let bodySum = 0;
  let bodyN = 0;
  for (const g of items) {
    const w = g.attrs.slot === "shoes" ? 0.8 : g.attrs.slot === "accessory" ? 0.3 : 1;
    sum += g.attrs.formality * w;
    wSum += w;
    if (g.attrs.slot === "top" || g.attrs.slot === "bottom" || g.attrs.slot === "dress") {
      bodySum += g.attrs.formality;
      bodyN++;
    }
  }
  const avg = wSum > 0 ? sum / wSum : 0;
  const bodyAvg = bodyN > 0 ? bodySum / bodyN : 0;
  // Out-of-band remains a hard gate (T-079 fuzz: street-level formality is
  // never recommended at office). The T-097 sparse-wardrobe fix targets the
  // NEW T-097 gates only; these two pre-existing band rejections stay.
  if (avg < band.min - 0.75 || avg > band.max + 0.75) return false;
  // T-102 F-B1: true impossibilities stay hard in normal + least-bad pools.
  if (hardOccasionBan(items, occasion)) return false;
  // T-084 F-O2 (Anay batch-01 #10/#11/#32): party carries a dressed FLOOR
  // on the body look — casual shoes must not drag an f4 dress below it,
  // and a tee-and-shorts average never limps in on accessory weight.
  if (occasionFamily(occasion) === "party") {
    if (bodyAvg < 3) return false;
    // Sable's consensus point: Anay's #10/#11/#32 reasoning NAMED the
    // shoes — the floor is unconditional on the shoe slot too, not just
    // the body average. #32's white f2 shoes are the exact offender:
    // party shoes clear formality ≥ 3.
    const shoes = items.find((g) => g.attrs.slot === "shoes");
    if (shoes && shoes.attrs.formality < 3) return false;
  }
  return true;
}

/**
 * T-097 F-N1/F-N2/F-N3 — occasion formality floors/ceilings as strong
 * scoring penalties. Converted from hard `occasionCompatible` gates in the
 * sparse-wardrobe fix (Rei review): taste wrongness ranks an outfit down,
 * it must never empty a 3-piece wardrobe.
 */
const TASTE_LOUD_PAIRS: [ColorName, ColorName][] = [
  ["pink", "green"],
  ["orange", "green"],
  ["yellow", "green"],
  ["teal", "red"],
  // T-229 F-P8: red accent over a cool green base (batch-05 #54). Consumed
  // only by the gym/beach/hot-errands loud checks + their least-bad penalty
  // — not the casual/date preferred gates (keeps never-mix + uniqueness).
  ["red", "green"],
];

/** T-229 F-P4: exact complementary pair check for the two named classes. */
function hasColorPair(items: Garment[], a: ColorName, b: ColorName): boolean {
  const colors = new Set(items.flatMap((g) => g.attrs.colors));
  return colors.has(a) && colors.has(b);
}

function hasTasteLoudPair(items: Garment[], occasion: Occasion): boolean {
  const family = occasionFamily(occasion);
  if (family === "party") return false;
  const colors = new Set(items.flatMap((g) => g.attrs.colors));
  return TASTE_LOUD_PAIRS.some(
    ([a, b]) =>
      colors.has(a) &&
      colors.has(b) &&
      (family !== "date" || (a === "teal" && b === "red")),
  );
}

/** T-325/T-336 F-T4/F-U6: least-bad loud-pair check — errands/travel use the
 * existing hasTasteLoudPair; party-family contexts (photoshoot, concert, ...)
 * where loud is normally a deliberate look count loud pairs in the least-bad
 * pass only (coherence demotion, never a preferred-pool gate). */
function hasLeastBadLoudPair(items: Garment[], occasion: Occasion): boolean {
  if (occasionFamily(occasion) === "party") {
    const colors = new Set(items.flatMap((g) => g.attrs.colors));
    return TASTE_LOUD_PAIRS.some(([a, b]) => colors.has(a) && colors.has(b));
  }
  return hasTasteLoudPair(items, occasion);
}

/** T-337 F-U7 (batch-09 rows 39/48/50/51): mixed-season coherence — a
 * confident knit/wool scarf with shorts or linen/chiffon summer pieces reads
 * incoherent in least-bad rows; cold scarf + trousers stays clean. */
function mixedSeasonScarf(items: Garment[]): boolean {
  const warmScarf = items.some((g) => {
    if (g.attrs.slot !== "accessory") return false;
    if ((g.attrs.subtype ?? "").trim().toLowerCase() !== "scarf") return false;
    const f = g.attrs.fabric;
    return !!f && f.confidence >= FABRIC_WEIGHT_MIN_CONF && (f.class === "knit" || f.class === "wool");
  });
  if (!warmScarf) return false;
  return items.some((g) => {
    if (g.attrs.slot === "bottom" && (g.attrs.subtype ?? "").trim().toLowerCase() === "shorts") return true;
    if (g.attrs.slot === "top" || g.attrs.slot === "bottom" || g.attrs.slot === "dress") {
      const f = g.attrs.fabric;
      return !!f && f.confidence >= FABRIC_WEIGHT_MIN_CONF && (f.class === "linen" || f.class === "chiffon");
    }
    return false;
  });
}

/** T-340 F-V1 (batch-10 rows 6/8): winter top + summer bottom coherence —
 * a confident knit/wool sweater (or sweater subtype) with shorts or a
 * linen/chiffon bottom at a mild casual 20–25° is not a clean pick; cold
 * sweater + trousers stays clean. Casual-scoped + temp-banded for uniqueness.
 * T-350 F-W2 (batch-11 rows 56/82): rainy-day joins the scope — knit
 * sweater over shorts at warm rain escaped the casual-only guard.
 * T-359 F-Y2 (mega row 70): date joins the scope at the same 20–25° band —
 * mild-date knit sweater + shorts was unmarked clean; least-bad + note.
 * Coffee/brunch date-family remain untouched (Anay only asked for date). */
function mixedSeasonWinterTopSummerBottom(
  items: Garment[],
  occasion: Occasion,
  tempC?: number,
): boolean {
  if (occasion !== "casual" && occasion !== "rainy-day" && occasion !== "date") return false;
  if (tempC === undefined || tempC < 20 || tempC >= 26) return false;
  const top = items.find((g) => g.attrs.slot === "top");
  if (!top) return false;
  const tf = top.attrs.fabric;
  const winterTop =
    (!!tf && tf.confidence >= FABRIC_WEIGHT_MIN_CONF && (tf.class === "knit" || tf.class === "wool")) ||
    (top.attrs.subtype ?? "").trim().toLowerCase() === "sweater";
  if (!winterTop) return false;
  const bottom = items.find((g) => g.attrs.slot === "bottom");
  if (!bottom) return false;
  if ((bottom.attrs.subtype ?? "").trim().toLowerCase() === "shorts") return true;
  const bf = bottom.attrs.fabric;
  return !!bf && bf.confidence >= FABRIC_WEIGHT_MIN_CONF && (bf.class === "linen" || bf.class === "chiffon");
}

/**
 * T-229 F-P6 (batch-05 #26/#27): sun/bucket hats are outdoor accessories —
 * never auto-attached on indoor office/date/party outfits. Beach/gym/casual
 * and other families stay allowed; legacy subtype-less accessories and
 * non-hat accessories (belt/bag/scarf) are unaffected.
 */
const INDOOR_HAT_RE = /(^|\s)(hats?|caps?)$/;

/** T-331 F-U1: work-from-home is a stay-home-like occasion — same comfort
 * ceiling, no-accessory rule and loungewear ranking as stay-home/sick-day. */
function isStayHomeLike(occasion: Occasion): boolean {
  return occasion === "stay-home" || occasion === "sick-day" || occasion === "work-from-home";
}

export function accessoryOccasionAllowed(g: Garment, occasion: Occasion): boolean {
  if (g.attrs.slot !== "accessory") return true;
  // T-300/T-331: no accessories (leather bag/hat/scarf/belt) at home or WFH —
  // loungewear only.
  if (isStayHomeLike(occasion)) return false;
  const family = occasionFamily(occasion);
  if (family !== "office" && family !== "date" && family !== "party") return true;
  const subtype = (g.attrs.subtype ?? "").trim().toLowerCase();
  return !INDOOR_HAT_RE.test(subtype);
}

/**
 * T-097 preferred-pool taste filter: candidates that satisfy the occasion
 * formality floors/ceilings and color-clash preferences are tried first.
 * It never returns -Infinity and never empties a sparse wardrobe — when no
 * candidate passes, `recommend()` falls back to the full pool ranked by
 * `occasionTastePenalty` with honest mismatch reasons.
 */
/** T-229 F-P5 (batch-05 #13): navy + black dark-core mismatch — a core black
 * piece (slot mass ≥ 0.75) plus navy outerwear (mass ≥ 0.75) with no white or
 * cream light contrast reads accidental; the T-085 two-color exception must
 * not fire when a third dark neutral (e.g. a brown belt) is present. This is
 * the preferred-pool gate; colorHarmony still adds the existing penalty and
 * "navy and black" reason, and recommend() falls back to least-bad honestly. */
function navyBlackMismatch(items: Garment[]): boolean {
  let hasNavy = false;
  let hasBlack = false;
  let lightContrast = false;
  let blackMass = 0;
  let navyMass = 0;
  for (const g of items) {
    const mass = SLOT_MASS[g.attrs.slot] ?? 0.5;
    for (const c of g.attrs.colors) {
      if (c === "navy") {
        hasNavy = true;
        if (mass > navyMass) navyMass = mass;
      }
      if (c === "black") {
        hasBlack = true;
        if (mass > blackMass) blackMass = mass;
      }
      if (c === "white" || c === "cream") lightContrast = true;
    }
  }
  return hasNavy && hasBlack && !lightContrast && blackMass >= 0.75 && navyMass >= 0.75;
}

/** T-246 F-O6: sneakers under a dressy body at office/errands — a clean
 * preferred pick only when the body is casual (bodyAvg ≤3, no dress f3+).
 * Sneakers are typed by v2 subtype (`sneakers` / `running shoes`); legacy
 * subtype-less rows are left alone (no reliable sneaker signal). Casual/
 * athleisure/casual-friday (casual family), travel/airport, gym and beach
 * are untouched. */
const SNEAKER_SUBTYPES = new Set(["sneakers", "running shoes"]);
function sneakerDressyMismatch(items: Garment[], occasion: Occasion): boolean {
  const family = occasionFamily(occasion);
  if (family !== "office" && occasion !== "errands") return false;
  const shoes = items.find((g) => g.attrs.slot === "shoes");
  if (!shoes || !shoes.attrs.subtype) return false;
  if (!SNEAKER_SUBTYPES.has(shoes.attrs.subtype)) return false;
  const body = items.filter(
    (g) => g.attrs.slot === "top" || g.attrs.slot === "bottom" || g.attrs.slot === "dress",
  );
  if (body.length === 0) return false;
  const bodyAvg = body.reduce((sum, g) => sum + g.attrs.formality, 0) / body.length;
  return bodyAvg > 3 || body.some((g) => g.attrs.slot === "dress" && g.attrs.formality >= 3);
}

/** T-300: evening/fancy fabric classes that read overdressed at home. */
const DRESSY_FABRICS = new Set(["velvet", "silk", "lace", "chiffon"]);

/** T-300: stay-home × evening/fancy wardrobe — a fancy body/shoes is not a
 * clean stay-home pick (routes to least-bad with an honest note). */
function stayHomeOverdressed(items: Garment[]): boolean {
  const body = items.filter(
    (g) => g.attrs.slot === "top" || g.attrs.slot === "bottom" || g.attrs.slot === "dress",
  );
  if (body.length === 0) return false;
  const bodyAvg = body.reduce((sum, g) => sum + g.attrs.formality, 0) / body.length;
  if (bodyAvg >= 4) return true;
  if (body.some((g) => g.attrs.fabric && DRESSY_FABRICS.has(g.attrs.fabric.class))) return true;
  const shoes = items.find((g) => g.attrs.slot === "shoes");
  const shoeSub = (shoes?.attrs.subtype ?? "").trim().toLowerCase();
  // T-318 F-S3 (Anay row 54): boots are outdoor footwear too — boots at any
  // formality fail stay-home (leather boots f3 previously passed).
  if (
    shoes &&
    (shoes.attrs.formality >= 4 ||
      shoeSub === "heels" ||
      shoeSub === "loafers" ||
      shoeSub === "loafer" ||
      /\bboots?$/.test(shoeSub))
  ) {
    return true;
  }
  return false;
}

/** T-351 F-W3 (batch-11 rows 11/12/13): cold-day home — outdoor wear reads
 * wrong indoors. A tailored or wool coat reads ready-to-leave; confident
 * leather/suede sneakers read outdoor shoes. Scoped to <15°: Anay-verified
 * clean rows at 20°+ (batch-09 WFH 21° rows 24/48/50, batch-10 sick-day 20°
 * rows 3/5) keep their leather sneakers — the miss is the cold-day story.
 * Relaxed cotton jackets stay (indoor layer at a cold home). */
const STAY_HOME_OUTDOOR_WEAR_MAX_TEMP = 15;

function stayHomeOutdoorCoat(items: Garment[], tempC?: number): boolean {
  if (tempC === undefined || tempC >= STAY_HOME_OUTDOOR_WEAR_MAX_TEMP) return false;
  const coat = items.find((g) => g.attrs.slot === "outerwear");
  if (!coat) return false;
  const sub = (coat.attrs.subtype ?? "").trim().toLowerCase();
  if (sub !== "coat") return false;
  const fab = coat.attrs.fabric;
  return coat.attrs.fit === "tailored" || (!!fab && fab.class === "wool");
}

/** T-357 F-X2 (batch-12 rows 88-90): boxy leather/suede jacket indoors at a
 * cold home reads outdoor wear — relaxed cotton jackets stay (T-351). */
function stayHomeLeatherJacket(items: Garment[], tempC?: number): boolean {
  if (tempC === undefined || tempC >= STAY_HOME_OUTDOOR_WEAR_MAX_TEMP) return false;
  const jacket = items.find((g) => g.attrs.slot === "outerwear");
  if (!jacket) return false;
  const sub = (jacket.attrs.subtype ?? "").trim().toLowerCase();
  if (sub !== "jacket" && sub !== "blazer") return false;
  const fab = jacket.attrs.fabric;
  return (
    !!fab &&
    fab.confidence >= FABRIC_WEIGHT_MIN_CONF &&
    (fab.class === "leather" || fab.class === "suede")
  );
}

/** T-357 F-X2 (batch-12 row 33): beach joggers/leggings are not beachwear. */
function beachJoggersMismatch(items: Garment[], occasion: Occasion): boolean {
  // Beach-only: pool relaxed light layers (batch-11 rows 68/69) stay clean.
  if (occasion !== "beach") return false;
  const bottom = items.find((g) => g.attrs.slot === "bottom");
  const sub = (bottom?.attrs.subtype ?? "").trim().toLowerCase();
  return sub === "joggers" || sub === "jogger" || sub === "leggings";
}

/** T-357 F-X2 (batch-12 rows 70/95): sandals or a chiffon body at the
 * conservative office occasions read too casual (reuses office note). */
function officeCasualWearMismatch(items: Garment[], occasion: Occasion, tempC?: number): boolean {
  if (occasion !== "office" && occasion !== "work" && occasion !== "interview") return false;
  const shoes = items.find((g) => g.attrs.slot === "shoes");
  const shoeSub = (shoes?.attrs.subtype ?? "").trim().toLowerCase();
  // T-335 pins dry office sandals at 26° as clean — gate cool/mild days only.
  if ((shoeSub === "sandals" || shoeSub === "sandal") && (tempC === undefined || tempC < 26)) return true;
  // T-324 pins work/interview 24° chiffon clean — office-only cool-day gate.
  if (occasion !== "office" || tempC === undefined || tempC >= 22) return false;
  return items.some((g) => {
    if (g.attrs.slot !== "top" && g.attrs.slot !== "bottom" && g.attrs.slot !== "dress") return false;
    const f = g.attrs.fabric;
    return !!f && f.confidence >= FABRIC_WEIGHT_MIN_CONF && f.class === "chiffon";
  });
}

/** T-357 F-X2 (batch-12 row 63): black loafers with a velvet dress at a
 * wedding read too casual for the dressy body. */
function weddingLoafersMismatch(items: Garment[], occasion: Occasion): boolean {
  if (occasion !== "wedding") return false;
  const shoes = items.find((g) => g.attrs.slot === "shoes");
  const shoeSub = (shoes?.attrs.subtype ?? "").trim().toLowerCase();
  if (shoeSub !== "loafers" && shoeSub !== "loafer") return false;
  const body = items.filter(
    (g) => g.attrs.slot === "top" || g.attrs.slot === "bottom" || g.attrs.slot === "dress",
  );
  if (body.length === 0) return false;
  const bodyAvg = body.reduce((sum, g) => sum + g.attrs.formality, 0) / body.length;
  if (bodyAvg >= 4) return true;
  return body.some((g) => {
    const f = g.attrs.fabric;
    return !!f && f.confidence >= FABRIC_WEIGHT_MIN_CONF && (f.class === "velvet" || f.class === "silk" || f.class === "lace");
  });
}

/** T-351 F-W3: confident leather/suede sneakers at a cold-day home — canvas
 * sneakers stay clean indoors (same confident-read gate as T-226/T-333). */
function stayHomeLeatherSneakers(items: Garment[], tempC?: number): boolean {
  if (tempC === undefined || tempC >= STAY_HOME_OUTDOOR_WEAR_MAX_TEMP) return false;
  const shoes = items.find((g) => g.attrs.slot === "shoes");
  const sub = (shoes?.attrs.subtype ?? "").trim().toLowerCase();
  if (!shoes || (sub !== "sneakers" && sub !== "sneaker")) return false;
  const fab = shoes.attrs.fabric;
  return (
    !!fab &&
    fab.confidence >= FABRIC_WEIGHT_MIN_CONF &&
    (fab.class === "leather" || fab.class === "suede")
  );
}

/** T-300: sweater/knit/wool body + open sandals — season-incoherent mix. */
function sweaterSandalsMix(items: Garment[]): boolean {
  const shoes = items.find((g) => g.attrs.slot === "shoes");
  const shoeSub = (shoes?.attrs.subtype ?? "").toLowerCase();
  if (!shoes || (shoeSub !== "sandals" && shoeSub !== "sandal")) return false;
  return items.some((g) => {
    if (g.attrs.slot !== "top" && g.attrs.slot !== "bottom" && g.attrs.slot !== "dress") return false;
    const sub = (g.attrs.subtype ?? "").toLowerCase();
    if (sub === "sweater") return true;
    const f = g.attrs.fabric;
    return !!f && f.confidence >= FABRIC_WEIGHT_MIN_CONF && (f.class === "knit" || f.class === "wool" || f.class === "velvet");
  });
}

/** T-303 (batch-06 F-Q5): date-family sloppy floor — a graphic tee plus a
 * baggy/oversized body piece at low formality (bodyAvg ≤2) reads too sloppy
 * for date night (Anay row 33: oversized graphic tee + baggy jeans). Only
 * the combination fails: a plain tee + regular jeans at date stays clean. */
const DATE_SLOPPY_FITS: ReadonlySet<string> = new Set(["baggy", "oversized"]);
function dateSloppyMismatch(items: Garment[], occasion: Occasion): boolean {
  if (occasionFamily(occasion) !== "date") return false;
  const body = items.filter(
    (g) => g.attrs.slot === "top" || g.attrs.slot === "bottom" || g.attrs.slot === "dress",
  );
  if (body.length === 0) return false;
  const bodyAvg = body.reduce((sum, g) => sum + g.attrs.formality, 0) / body.length;
  if (bodyAvg > 2) return false;
  const graphicTee = body.some(
    (g) =>
      g.attrs.slot === "top" &&
      g.attrs.pattern === "graphic" &&
      (g.attrs.subtype === "t-shirt" || g.attrs.subtype === "tee"),
  );
  const baggy = body.some((g) => DATE_SLOPPY_FITS.has(g.attrs.fit));
  return graphicTee && baggy;
}

/** T-332 F-U2 (batch-09 rows 9/26/27/46/47): warm-date (≥24°) ceiling —
 * heavy pieces (velvet body, boots, knit/wool scarf) and low-formality
 * bodies (avg <2.5: tee/joggers/running-shoes looks) are wrong for a 24°
 * date. Date 20°/cool dates stay untouched. */
export const DATE_WARM_MIN_TEMP = 24;
export const DATE_WARM_MAX_TEMP = 26;

function dateWarmHeavy(items: Garment[]): boolean {
  const body = items.filter(
    (g) => g.attrs.slot === "top" || g.attrs.slot === "bottom" || g.attrs.slot === "dress",
  );
  if (body.some((g) => g.attrs.fabric?.class === "velvet")) return true;
  const shoes = items.find((g) => g.attrs.slot === "shoes");
  const shoeSub = (shoes?.attrs.subtype ?? "").trim().toLowerCase();
  if (shoes && /\bboots?$/.test(shoeSub)) return true;
  return items.some((g) => {
    if (g.attrs.slot !== "accessory") return false;
    if ((g.attrs.subtype ?? "").trim().toLowerCase() !== "scarf") return false;
    const f = g.attrs.fabric;
    return !!f && f.confidence >= FABRIC_WEIGHT_MIN_CONF && (f.class === "knit" || f.class === "wool");
  });
}

function dateWarmCasual(items: Garment[]): boolean {
  const body = items.filter(
    (g) => g.attrs.slot === "top" || g.attrs.slot === "bottom" || g.attrs.slot === "dress",
  );
  if (body.length === 0) return false;
  const bodyAvg = body.reduce((sum, g) => sum + g.attrs.formality, 0) / body.length;
  if (bodyAvg < 2) return true;
  if (
    body.some((g) => {
      const sub = (g.attrs.subtype ?? "").trim().toLowerCase();
      return sub === "t-shirt" || sub === "joggers";
    })
  ) {
    return true;
  }
  const shoes = items.find((g) => g.attrs.slot === "shoes");
  return (shoes?.attrs.subtype ?? "").trim().toLowerCase() === "running shoes";
}

function dateWarmMismatch(items: Garment[], occasion: Occasion, tempC?: number): boolean {
  // T-332 scope: the named date occasions only (coffee/brunch share the date
  // family but are daytime-casual contexts — the ceiling must not leak).
  if (occasion !== "date" && occasion !== "date-night") return false;
  if (tempC === undefined || tempC < DATE_WARM_MIN_TEMP || tempC >= DATE_WARM_MAX_TEMP) return false;
  return dateWarmCasual(items) || dateWarmHeavy(items);
}

/** T-356 F-X1 (batch-12 rows 36/37): date-family contexts in cool rain
 * without outerwear are not clean picks — any body fabric. T-322 keeps its
 * light-fabric scope for other contexts; weatherRule already owns the
 * "no cover for the rain" note + base penalty. */
function dateRainMissingOuterwear(
  items: Garment[],
  occasion: Occasion,
  tempC?: number,
  isRaining = false,
): boolean {
  if (occasion !== "date" && occasion !== "date-night") return false;
  if (!isRaining || tempC === undefined) return false;
  if (tempC < RAIN_OUTERWEAR_MIN_TEMP || tempC >= RAIN_OUTERWEAR_MAX_TEMP) return false;
  return !items.some((g) => g.attrs.slot === "outerwear");
}

/** T-356 F-X1 (batch-12 rows 36/37): leggings/joggers bottoms at a rainy
 * date read gym wear — least-bad with an honest note. Rain-coupled: dry 23°
 * joggers stay clean (T-332 held boundary test), and ≥24° is T-332's
 * warm-date ceiling (avoids double demotion). */
function dateAthleisureMismatch(
  items: Garment[],
  occasion: Occasion,
  tempC?: number,
  isRaining = false,
): boolean {
  if (occasion !== "date" && occasion !== "date-night") return false;
  if (!isRaining) return false;
  if (tempC !== undefined && tempC >= DATE_WARM_MIN_TEMP) return false;
  return items.some((g) => {
    if (g.attrs.slot !== "bottom") return false;
    const sub = (g.attrs.subtype ?? "").trim().toLowerCase();
    return sub === "leggings" || sub === "joggers";
  });
}

/** T-302 F-Q4: boots at a wedding are a hard fashion miss (subtype boot/boots;
 * date/party/concert/funeral keep boots). */
function bootsAtWedding(items: Garment[], occasion: Occasion): boolean {
  if (occasion !== "wedding") return false;
  const shoes = items.find((g) => g.attrs.slot === "shoes");
  if (!shoes) return false;
  const sub = (shoes.attrs.subtype ?? "").trim().toLowerCase();
  return /\bboots?$/.test(sub);
}

/** T-342 F-V3 (batch-10 row 39): all-white/cream wedding body — bride's
 * territory. Narrow: only when EVERY body piece is white/cream; mixed
 * white-top + navy-bottom, white shoes/accessories, and dark/colour wedding
 * looks stay clean; non-wedding untouched. */
const BRIDE_WHITE_COLORS: ReadonlySet<ColorName> = new Set<ColorName>(["white", "cream"]);
function brideWhiteMismatch(items: Garment[], occasion: Occasion): boolean {
  if (occasion !== "wedding") return false;
  const body = items.filter(
    (g) => g.attrs.slot === "top" || g.attrs.slot === "bottom" || g.attrs.slot === "dress",
  );
  if (body.length === 0) return false;
  return body.every(
    (g) => g.attrs.colors.length > 0 && g.attrs.colors.every((c) => BRIDE_WHITE_COLORS.has(c)),
  );
}

/** T-349 F-W1 (batch-11 rows 1/40/41/42/67): pool venue ceiling — poolside
 * is light layers only: heavy outerwear (confident wool/leather/suede or a
 * tailored coat), jeans, or a scarf are too much city gear; relaxed cotton
 * jackets + shorts/tank/joggers stay clean. Pool-scoped (beach/gym untouched). */
function poolVenueMismatch(items: Garment[], occasion: Occasion): boolean {
  if (occasion !== "pool") return false;
  const outer = items.find((g) => g.attrs.slot === "outerwear");
  if (outer) {
    const f = outer.attrs.fabric;
    const sub = (outer.attrs.subtype ?? "").trim().toLowerCase();
    const fit = (outer.attrs.fit ?? "").trim().toLowerCase();
    const heavyFab =
      !!f && f.confidence >= FABRIC_WEIGHT_MIN_CONF && (f.class === "wool" || f.class === "leather" || f.class === "suede");
    if (heavyFab || (sub === "coat" && fit === "tailored")) return true;
  }
  if (
    items.some(
      (g) => g.attrs.slot === "bottom" && (g.attrs.subtype ?? "").trim().toLowerCase() === "jeans",
    )
  ) {
    return true;
  }
  if (
    items.some(
      (g) =>
        g.attrs.slot === "accessory" &&
        (g.attrs.subtype ?? "").trim().toLowerCase() === "scarf",
    )
  ) {
    return true;
  }
  return false;
}

/** T-316 F-S1: funeral — bright body colors read wrong at a funeral even
 * under a black blazer (Anay rows 65/66: pink chiffon / green floral silk).
 * Muted/dark neutrals (black/white/grey/navy/brown/cream/tan/blue) stay OK. */
const FUNERAL_BRIGHT_COLORS: ReadonlySet<ColorName> = new Set<ColorName>([
  "pink",
  "green",
  "red",
  "orange",
  "yellow",
  "purple",
  "teal",
]);

function funeralBrightOrFloral(items: Garment[]): boolean {
  const body = items.filter(
    (g) => g.attrs.slot === "top" || g.attrs.slot === "bottom" || g.attrs.slot === "dress",
  );
  return body.some(
    (g) =>
      g.attrs.colors.some((c) => FUNERAL_BRIGHT_COLORS.has(c)) ||
      g.attrs.pattern === "floral",
  );
}

/** T-316 F-S1: open-toe sandals don't belong at a funeral; closed heels,
 * boots, flats stay allowed (Anay row 66 tan sandals; black heels in row 65
 * are not the miss). */
function funeralSandals(items: Garment[]): boolean {
  const shoes = items.find((g) => g.attrs.slot === "shoes");
  if (!shoes) return false;
  const sub = (shoes.attrs.subtype ?? "").trim().toLowerCase();
  return sub === "sandals" || sub === "sandal";
}

function funeralMismatch(items: Garment[], occasion: Occasion): boolean {
  if (occasion !== "funeral") return false;
  return funeralBrightOrFloral(items) || funeralSandals(items);
}

/**
 * T-358 F-Y1: cold-temp (<=10°) white/cream heels are a summer shoe family —
 * not a clean cold-weather pick (Mega Pastel rows 39/40/51/52 at 8°).
 * Black/dark heels stay allowed (interview 4° rows clean).
 */
const COLD_WHITE_HEELS_MAX_TEMP = 10;
export function coldWhiteHeelsMismatch(items: Garment[], tempC?: number): boolean {
  if (tempC === undefined || tempC > COLD_WHITE_HEELS_MAX_TEMP) return false;
  const shoes = items.find((g) => g.attrs.slot === "shoes");
  if (!shoes) return false;
  const sub = (shoes.attrs.subtype ?? "").trim().toLowerCase();
  if (sub !== "heels" && sub !== "heel") return false;
  return shoes.attrs.colors.some((c) => c === "white" || c === "cream");
}

/**
 * T-358 F-Y1: cold funeral (<=15°) — light/summery body (linen/chiffon or
 * white/cream palette) fails preferred (Mega Pastel row 36). Narrow scope:
 * funeral 26° rows stay as Anay rated them; not a general funeral color gate.
 */
const COLD_FUNERAL_MAX_TEMP = 15;
const COLD_FUNERAL_LIGHT_FABRICS = new Set(["linen", "chiffon"]);
const COLD_FUNERAL_LIGHT_COLORS = new Set(["white", "cream"]);
export function coldFuneralLightMismatch(
  items: Garment[],
  occasion: Occasion,
  tempC?: number,
): boolean {
  if (occasion !== "funeral" || tempC === undefined || tempC > COLD_FUNERAL_MAX_TEMP) return false;
  const body = items.filter(
    (g) => g.attrs.slot === "top" || g.attrs.slot === "bottom" || g.attrs.slot === "dress",
  );
  return body.some((g) => {
    const fab = g.attrs.fabric?.class;
    return (
      (!!fab && COLD_FUNERAL_LIGHT_FABRICS.has(fab)) ||
      g.attrs.colors.some((c) => COLD_FUNERAL_LIGHT_COLORS.has(c))
    );
  });
}

/**
 * T-324 F-T3 (Anay batch-08 rows 43/46): professional presentation/client-
 * meeting contexts — beach-y body fabrics (chiffon/linen/canvas), denim
 * outerwear, canvas accessories and sandals/canvas shoes are not clean picks.
 * Scoped to presentation/client-meeting so work/interview keep their existing
 * gates and rated-clean regen rows (e.g. work 24° pink chiffon dress) hold.
 */
const PROFESSIONAL_BEACHY_FABRICS = new Set(["chiffon", "linen", "canvas"]);

function professionalCasualMismatch(items: Garment[], occasion: Occasion): boolean {
  if (occasion !== "presentation" && occasion !== "client-meeting") return false;
  for (const g of items) {
    const slot = g.attrs.slot;
    const fab = g.attrs.fabric?.class;
    const sub = (g.attrs.subtype ?? "").trim().toLowerCase();
    if ((slot === "top" || slot === "bottom" || slot === "dress") && fab && PROFESSIONAL_BEACHY_FABRICS.has(fab)) {
      return true;
    }
    if (slot === "outerwear" && fab === "denim") return true;
    if (slot === "accessory" && fab === "canvas") return true;
    if (slot === "shoes" && (sub === "sandals" || sub === "sandal" || fab === "canvas")) return true;
  }
  return false;
}

/** T-353 F-W5 (batch-11 row 5): festival office-core mismatch — a tailored
 * wool coat + smart shoes (loafers/dress shoes/oxfords/heels) + a dressy
 * bottom (skirt/trousers) reads office-formal at a festival. Festival clean
 * rows 6-7 (jeans/sneakers anchors) and 47-49/73-75 (leather/cotton jackets,
 * boots/sneakers) stay clean. Festival-scoped only. */
const FESTIVAL_SMART_SHOES: ReadonlySet<string> = new Set([
  "loafers",
  "loafer",
  "dress shoes",
  "oxfords",
  "heels",
]);
const FESTIVAL_DRESSY_BOTTOMS: ReadonlySet<string> = new Set(["skirt", "trousers", "culottes", "slacks"]);

function festivalOfficeMismatch(items: Garment[], occasion: Occasion): boolean {
  if (occasion !== "festival") return false;
  const outer = items.find((g) => g.attrs.slot === "outerwear");
  if (!outer) return false;
  const sub = (outer.attrs.subtype ?? "").trim().toLowerCase();
  const fit = (outer.attrs.fit ?? "").trim().toLowerCase();
  const fab = outer.attrs.fabric;
  const tailoredWoolCoat =
    sub === "coat" && fit === "tailored" && !!fab && fab.confidence >= FABRIC_WEIGHT_MIN_CONF && fab.class === "wool";
  if (!tailoredWoolCoat) return false;
  const shoes = items.find((g) => g.attrs.slot === "shoes");
  const shoeSub = (shoes?.attrs.subtype ?? "").trim().toLowerCase();
  if (!shoes || !FESTIVAL_SMART_SHOES.has(shoeSub)) return false;
  const bottom = items.find((g) => g.attrs.slot === "bottom");
  const bottomSub = (bottom?.attrs.subtype ?? "").trim().toLowerCase();
  return !!bottom && FESTIVAL_DRESSY_BOTTOMS.has(bottomSub);
}

export function tasteCompatible(
  items: Garment[],
  occasion: Occasion,
  tempC?: number,
  isRaining = false,
): boolean {
  const body = items.filter(
    (g) => g.attrs.slot === "top" || g.attrs.slot === "bottom" || g.attrs.slot === "dress",
  );
  const bodyAvg = body.length > 0 ? body.reduce((sum, g) => sum + g.attrs.formality, 0) / body.length : 0;
  const shoes = items.find((g) => g.attrs.slot === "shoes");
  const family = occasionFamily(occasion);
  if (family === "office") {
    if (body.length > 0 && bodyAvg < 3) return false;
    if (body.length > 0 && bodyAvg > 4) return false;
    if (body.some((g) => g.attrs.slot === "dress") && shoes && shoes.attrs.formality >= 5) return false;
  }
  if (family === "casual" && body.length > 0 && bodyAvg >= 4) return false;
  // T-300/T-331: stay-home & work-from-home comfort — evening/fancy pieces,
  // heels/boots/loafers are not a clean pick.
  if (
    isStayHomeLike(occasion) &&
    (stayHomeOverdressed(items) ||
      stayHomeOutdoorCoat(items, tempC) ||
      stayHomeLeatherJacket(items, tempC) ||
      stayHomeLeatherSneakers(items, tempC))
  ) {
    return false;
  }
  // T-357 F-X2: beach joggers/leggings are not beachwear.
  if (beachJoggersMismatch(items, occasion)) return false;
  // T-357 F-X2: sandals/chiffon at conservative office occasions.
  if (officeCasualWearMismatch(items, occasion, tempC)) return false;
  // T-357 F-X2: loafers with a dressy wedding body.
  if (weddingLoafersMismatch(items, occasion)) return false;
  // T-300: conservative formal occasions — skin-tight body pieces route to
  // least-bad (velvet/silk non-skin-tight stay clean; party/date untouched).
  if (family === "office" && body.some((g) => g.attrs.fit === "skin-tight")) return false;
  // T-302 F-Q3 (Anay batch-06 5/57/59/60): velvet body pieces are demoted
  // below work/interview formal contexts regardless of temperature; date/
  // party keep velvet (T-300 non-skin-tight velvet test updated accordingly).
  if (family === "office" && body.some((g) => g.attrs.fabric?.class === "velvet")) return false;
  // T-334 F-U4 (Anay batch-09 row 70): velvet body pieces read evening-only —
  // demote in daytime casual/errands families to the least-bad pool. Date/
  // party/wedding keep velvet allowed (existing T-302/T-300 rules).
  if (
    ((family === "casual" &&
      occasion !== "work-from-home" &&
      occasion !== "rainy-day") ||
      family === "errands" ||
      occasion === "coffee") &&
    body.some((g) => g.attrs.fabric?.class === "velvet")
  ) {
    return false;
  }
  // T-302 F-Q4 (Anay batch-06 10): no boots at a wedding, any temperature.
  if (bootsAtWedding(items, occasion)) return false;
  // T-349 F-W1: pool venue ceiling — heavy outerwear/jeans/scarf are not a
  // clean poolside pick (relaxed light layers stay clean).
  if (poolVenueMismatch(items, occasion)) return false;
  // T-342 F-V3: all-white/cream wedding body (bride's territory) is not a
  // clean guest pick — least-bad with the honest note.
  if (brideWhiteMismatch(items, occasion)) return false;
  // T-316 F-S1: funeral — bright/floral body or sandals is not a clean pick.
  if (funeralMismatch(items, occasion)) return false;
  // T-358 F-Y1: cold funeral light/summery body + cold-temp white heels.
  if (coldFuneralLightMismatch(items, occasion, tempC)) return false;
  if (coldWhiteHeelsMismatch(items, tempC)) return false;
  // T-324 F-T3: professional presentation/client-meeting — beach-y fabrics,
  // denim outerwear, canvas accessories/shoes, sandals route to least-bad.
  if (professionalCasualMismatch(items, occasion)) return false;
  // T-353 F-W5: festival office-core (tailored wool coat + smart shoes +
  // dressy bottom) routes to the least-bad pool.
  if (festivalOfficeMismatch(items, occasion)) return false;
  // T-246 F-O6: sneakers under a dressy body at office/errands route to the
  // least-bad pool (honest mismatch line) instead of a clean top-3 pick.
  if (sneakerDressyMismatch(items, occasion)) return false;
  // T-303 (batch-06 F-Q5): date-family sloppy floor — oversized graphic tee +
  // baggy jeans at bodyAvg ≤2 is not a clean date-night pick.
  if (dateSloppyMismatch(items, occasion)) return false;
  // T-332 (batch-09 F-U2): warm-date (≥24°) ceiling — heavy layers or a
  // too-casual body are not clean date picks.
  if (dateWarmMismatch(items, occasion, tempC)) return false;
  // T-356 F-X1: athleisure bottoms at a date route to least-bad honestly.
  if (dateAthleisureMismatch(items, occasion, tempC, isRaining)) return false;
  // T-226: heat × heavy-fabric preferred-pool gate — a confident warm fabric
  // read (wool/velvet/knit/leather/suede/denim) on body/shoes (or a knit/wool
  // scarf) at ≥26° is not a clean-weather option. When a wardrobe has no
  // cooler candidate, recommend() falls back to the least-bad pool and marks
  // it honestly (F-B2: coherent winter layers = wardrobe gap, not clean pick).
  if (heatFabricMismatch(items, tempC) > 0) return false;
  if (coldFabricMismatch(items, tempC) > 0) return false;
  // T-350 F-W2: open shoes in rain fail preferred at ANY temperature —
  // temp-blind gate (rainShoeMismatch keeps the temp-weighted penalty for
  // least-bad scoring). Supersedes the T-298 ≥24° gate softness and subsumes
  // the T-335 office-specific line (office tests still hold via this gate).
  if (hasOpenRainShoes(items, isRaining === true)) return false;
  // T-305 (batch-06 F-Q1): rain × velvet/silk body + canvas sneakers are not
  // clean preferred picks; sparse wardrobes fall back to least-bad honestly.
  if (rainFabricMismatch(items, isRaining) > 0) return false;
  if (rainCanvasSneakerMismatch(items, isRaining)) return false;
  // T-322 (batch-08 F-T1): cool rain (10–20°) without outerwear is not a
  // clean preferred pick — least-bad pool + "no cover for the rain".
  if (rainMissingOuterwear(items, isRaining, tempC)) return false;
  // T-356 F-X1: date-family cool rain without a jacket is not a clean pick.
  if (dateRainMissingOuterwear(items, occasion, tempC, isRaining)) return false;
  // T-299 (batch-06 judge family): bare legs below 15° are not a clean
  // preferred pick — the least-bad pool marks the cold-shorts mismatch.
  if (coldShortsMismatch(items, tempC) > 0) return false;
  // T-340 (batch-10 F-V1): winter top + summer bottom at mild casual — not a
  // clean pick (sweater + shorts / linen bottom).
  if (mixedSeasonWinterTopSummerBottom(items, occasion, tempC)) return false;
  // T-317 (batch-06 F-S2): rain widens the shorts gap to 20°.
  if (rainShortsMismatch(items, isRaining, tempC) > 0) return false;
  // T-229 F-P5 (batch-05 #13): navy+black dark core with a third dark neutral
  // (brown belt) and no white/cream contrast is not a clean preferred pick.
  if (navyBlackMismatch(items)) return false;
  // T-229 F-P4 (batch-05 #56/#58): the two named complementary clashes are
  // not clean preferred picks (casual pink+green, date teal+red). Narrow by
  // design — the T-103 uniqueness headroom cannot absorb a global loud-pair
  // pool rejection. Sparse 3-piece fallback still returns least-bad.
  if (family === "casual" && hasColorPair(items, "pink", "green")) return false;
  // T-300: travel/errands sparse path — pink+green is a loud complement here
  // too (row 77 sparse travel probe); sparse fallback stays least-bad.
  if (family === "errands" && hasColorPair(items, "pink", "green")) return false;
  if (family === "date" && hasColorPair(items, "teal", "red")) return false;
  if (family === "errands" && tempC !== undefined && tempC >= 28) {
    for (const g of items) {
      if (
        g.attrs.formality > 2 &&
        (g.attrs.slot === "top" || g.attrs.slot === "bottom" || g.attrs.slot === "dress" || g.attrs.slot === "shoes")
      ) {
        return false;
      }
    }
    if (hasTasteLoudPair(items, occasion)) return false;
  }
  if (family === "gym" || family === "beach") {
    for (const g of items) {
      if (
        g.attrs.formality > 2 &&
        (g.attrs.slot === "top" || g.attrs.slot === "bottom" || g.attrs.slot === "dress" || g.attrs.slot === "shoes")
      ) {
        return false;
      }
    }
    if (hasTasteLoudPair(items, occasion)) return false;
  }
  // T-229 F-P3 (batch-05 #21/#33): gym needs its athletic pieces — a typed
  // non-athletic top/bottom (jeans, linen blouse) is a stretch, not a clean
  // pick. Fails strict → the least-bad pool carries it with the honest line.
  // Subtype-less (legacy) pieces skip; leggings join the gym set so a
  // corrected athleisure bottom doesn't false-fail.
  if (family === "gym") {
    for (const g of items) {
      if ((g.attrs.slot === "top" || g.attrs.slot === "bottom") && g.attrs.subtype) {
        const set = OCCASION_SUBTYPES.gym?.[g.attrs.slot];
        if (set && !set.has(g.attrs.subtype)) return false;
      }
    }
    // T-323 F-T2 (batch-08 row 54): sandals and sun hats are not gym gear.
    const gymShoes = items.find((g) => g.attrs.slot === "shoes");
    const gymShoeSub = (gymShoes?.attrs.subtype ?? "").trim().toLowerCase();
    if (gymShoeSub === "sandals" || gymShoeSub === "sandal") return false;
    if (
      items.some(
        (g) =>
          g.attrs.slot === "accessory" &&
          INDOOR_HAT_RE.test((g.attrs.subtype ?? "").trim().toLowerCase()),
      )
    ) {
      return false;
    }
    // T-333 F-U3 (batch-09 rows 53/54): yoga — scarves and leather/suede
    // shoes are not mat gear (canvas sneakers/tee/leggings stay clean).
    if (occasion === "yoga") {
      if (
        items.some(
          (g) =>
            g.attrs.slot === "accessory" &&
            (g.attrs.subtype ?? "").trim().toLowerCase() === "scarf",
        )
      ) {
        return false;
      }
      const shoesFab = gymShoes?.attrs.fabric;
      if (
        shoesFab &&
        shoesFab.confidence >= FABRIC_WEIGHT_MIN_CONF &&
        (shoesFab.class === "leather" || shoesFab.class === "suede")
      ) {
        return false;
      }
    }
  }
  // T-229 F-P7 (batch-05 #60): at ≤4° an outfit with no outerwear is a
  // wardrobe gap, not a clean pick — fail strict so the least-bad pool
  // discloses the stretch. Wardrobes with no outerwear at all read every
  // cold outfit as least-bad, which is the honest state.
  if (tempC !== undefined && tempC <= 4 && !items.some((g) => g.attrs.slot === "outerwear")) {
    return false;
  }
  // T-341 F-V2 (batch-10 rows 73/74): dry 5–9° without outerwear is a cold
  // wardrobe gap too — fail preferred so least-bad discloses the missing
  // coat (rain keeps its own cover rules; 10°+ / T-127 bands untouched).
  if (
    tempC !== undefined &&
    tempC >= 5 &&
    tempC < 10 &&
    !isRaining &&
    !items.some((g) => g.attrs.slot === "outerwear")
  ) {
    return false;
  }
  return true;
}

export function occasionTastePenalty(
  items: Garment[],
  occasion: Occasion,
  tempC?: number,
  leastBad = false,
  isRaining = false,
): { penalty: number; notes: string[] } {
  const notes: string[] = [];
  let penalty = 0;
  const body = items.filter(
    (g) => g.attrs.slot === "top" || g.attrs.slot === "bottom" || g.attrs.slot === "dress",
  );
  const bodyAvg = body.length > 0 ? body.reduce((sum, g) => sum + g.attrs.formality, 0) / body.length : 0;
  const shoes = items.find((g) => g.attrs.slot === "shoes");
  const pushNote = (note: string) => {
    if (!notes.includes(note)) notes.push(note);
  };
  const dressyBody = body.length > 0 && bodyAvg >= 4;
  const sneakerDrag = !!shoes && dressyBody && shoes.attrs.formality <= 2 && bodyAvg - shoes.attrs.formality >= 2;
  const dressySneaker = sneakerDressyMismatch(items, occasion);
  const family = occasionFamily(occasion);
  if (dressySneaker) pushNote("sneakers drag a dressy body down");
  if (family === "date" && dateSloppyMismatch(items, occasion)) {
    penalty += 2.4;
    pushNote("too sloppy for a date");
  }
  // T-332 F-U2: warm-date ceiling — rank too-casual and too-warm picks down.
  if (
    (occasion === "date" || occasion === "date-night") &&
    tempC !== undefined &&
    tempC >= DATE_WARM_MIN_TEMP &&
    tempC < DATE_WARM_MAX_TEMP
  ) {
    if (dateWarmCasual(items)) {
      penalty += 2.4;
      pushNote("too casual for a date");
    }
    if (dateWarmHeavy(items)) {
      penalty += 1.8;
      pushNote("too warm for a date");
    }
  }
  // T-356 F-X1: athleisure bottoms at a rainy date rank least-bad down.
  if (dateAthleisureMismatch(items, occasion, tempC, isRaining)) {
    penalty += 2.4;
    pushNote("too athletic for a date");
  }

  if (isStayHomeLike(occasion)) {
    // T-300/T-331: rank loungewear/casual above fancy pieces in the least-bad pool.
    for (const g of body) {
      const fab = g.attrs.fabric;
      if ((fab && DRESSY_FABRICS.has(fab.class)) || g.attrs.formality >= 4) {
        penalty += 1.2;
        pushNote("too dressed up for staying in");
      }
    }
    if (shoes) {
      const shoeSub = (shoes.attrs.subtype ?? "").trim().toLowerCase();
      if (/\bboots?$/.test(shoeSub)) {
        // T-318 F-S3: boots are outdoor footwear — honest note + penalty.
        penalty += 1.0;
        pushNote("boots aren't for staying in");
      } else if (
        shoes.attrs.formality >= 4 ||
        shoeSub === "heels" ||
        shoeSub === "loafers" ||
        shoeSub === "loafer"
      ) {
        penalty += 0.8;
        pushNote("too dressed up for staying in");
      }
    }
    // T-351 F-W3: outdoor wear indoors — rank least-bad with honest notes.
    if (stayHomeOutdoorCoat(items, tempC)) {
      penalty += 1.0;
      pushNote("a coat isn't for staying in");
    }
    if (stayHomeLeatherJacket(items, tempC)) {
      penalty += 1.0;
      pushNote("a leather jacket isn't for staying in");
    }
    if (stayHomeLeatherSneakers(items, tempC)) {
      penalty += 1.0;
      pushNote("leather sneakers aren't for staying in");
    }
  }
  // T-302 F-Q4: boots at a wedding — penalty ranks least-bad + names it.
  if (bootsAtWedding(items, occasion)) {
    penalty += 1.4;
    pushNote("boots don't belong at a wedding");
  }
  // T-357 F-X2: beach joggers/leggings rank least-bad (no new copy).
  if (beachJoggersMismatch(items, occasion)) {
    penalty += 1.0;
  }
  // T-357 F-X2: sandals/chiffon at conservative office — reuses office note.
  if (officeCasualWearMismatch(items, occasion, tempC)) {
    penalty += 1.2;
    pushNote("too casual for the office");
  }
  // T-357 F-X2: loafers with a dressy wedding body — honest note.
  if (weddingLoafersMismatch(items, occasion)) {
    penalty += 1.2;
    pushNote("loafers don't belong at a wedding");
  }
  // T-349 F-W1: pool venue ceiling — rank least-bad down + honest note.
  if (poolVenueMismatch(items, occasion)) {
    penalty += 2.4;
    pushNote("poolside calls for lighter layers");
  }
  // T-342 F-V3: all-white/cream wedding body — rank least-bad down + note.
  if (brideWhiteMismatch(items, occasion)) {
    penalty += 2.0;
    pushNote("white is for the bride");
  }
  // T-353 F-W5: festival office-core — rank least-bad down + honest line.
  if (festivalOfficeMismatch(items, occasion)) {
    penalty += 2.0;
    pushNote("too formal for a festival");
  }
  // T-316 F-S1: funeral — bright/floral body and sandals rank down in the
  // least-bad pool with honest notes.
  if (occasion === "funeral") {
    if (funeralBrightOrFloral(items)) {
      penalty += 2.4;
      pushNote("too bright for a funeral");
    }
    if (funeralSandals(items)) {
      penalty += 1.4;
      pushNote("sandals don't belong at a funeral");
    }
    // T-358 F-Y1: cold funeral light/summery outfit ranks down with note.
    if (coldFuneralLightMismatch(items, occasion, tempC)) {
      penalty += 2.0;
      pushNote("too light for a cold funeral");
    }
  }
  if (family === "office") {
    // T-324 F-T3: professional presentation/client-meeting — beach-y pieces
    // rank down with an honest occasion-specific line.
    if (professionalCasualMismatch(items, occasion)) {
      penalty += 1.8;
      pushNote(
        occasion === "client-meeting"
          ? "too casual for a client meeting"
          : "too casual for a presentation",
      );
    }
    // T-300: skin-tight body pieces read too bold for conservative office/
    // interview contexts (penalty ranks least-bad; preferred gate above).
    const skinTight = body.filter((g) => g.attrs.fit === "skin-tight");
    if (skinTight.length > 0) {
      penalty += 1.4 * skinTight.length;
      pushNote("skin-tight pieces read too bold for the office");
    }
    // T-302 F-Q3: velvet body pieces read too dressy for the office family.
    const velvet = body.filter((g) => g.attrs.fabric?.class === "velvet");
    if (velvet.length > 0) {
      penalty += 1.2 * velvet.length;
      pushNote("velvet reads too dressy for the office");
    }
    if (body.length > 0 && bodyAvg < 3) {
      penalty += (3 - bodyAvg) * 1.6;
      pushNote("too casual for the office");
      if (shoes?.attrs.subtype === "running shoes") {
        penalty += 0.6;
        pushNote("running shoes read too athletic for the office");
      }
    }
    if (body.length > 0 && bodyAvg > 4) {
      penalty += (bodyAvg - 4) * 1.2;
      pushNote("too dressed up for the office");
    }
    if (body.some((g) => g.attrs.slot === "dress") && shoes && shoes.attrs.formality >= 5) {
      penalty += 1.6;
      pushNote("evening heels read too formal for the office");
    }
  }
  // T-334 F-U4 (Anay batch-09 row 70): daytime velvet demotion — ranks the
  // least-bad fallback below coherent daytime picks + names the mismatch.
  // stay-home/sick-day already carry the stay-home note (T-300).
  if (
    ((family === "casual" &&
      occasion !== "stay-home" &&
      occasion !== "sick-day" &&
      occasion !== "work-from-home" &&
      occasion !== "rainy-day") ||
      family === "errands" ||
      occasion === "coffee") &&
    body.some((g) => g.attrs.fabric?.class === "velvet")
  ) {
    const velvet = body.filter((g) => g.attrs.fabric?.class === "velvet");
    penalty += 1.2 * velvet.length;
    pushNote("velvet reads too dressy for daytime");
  }
  if (family === "casual" && body.length > 0 && bodyAvg >= 4) {
    penalty += (bodyAvg - 3) * 1.6;
    pushNote("too dressy for casual");
    if (sneakerDrag) {
      penalty += 6.0;
      pushNote("sneakers drag a dressy body down");
    }
  }
  if (family === "errands" && tempC !== undefined && tempC >= 28) {
    for (const g of items) {
      if (
        g.attrs.formality > 2 &&
        (g.attrs.slot === "top" || g.attrs.slot === "bottom" || g.attrs.slot === "dress" || g.attrs.slot === "shoes")
      ) {
        penalty += (g.attrs.formality - 2) * 1.2;
        pushNote("overdressed for hot errands");
      }
    }
    if (sneakerDrag) {
      penalty += 6.0;
      pushNote("sneakers drag a dressy body down");
    }
    if (hasTasteLoudPair(items, occasion)) {
      penalty += 3.5;
      pushNote("loud complementary clash for hot errands");
    }
  }
  // T-319 F-S4 (Anay row 79) + T-325 F-T4 (batch-08 row 64): least-bad
  // coherence scorer demotes loud complementary clashes in fallback rows —
  // sparse travel 15° pink+green and photoshoot 21° pink+green were ranked
  // coherent. Scoped to the least-bad pass only (normal preferred-pool
  // scoring unchanged: the uniqueness sim showed an always-on penalty
  // narrowed top-1 spread); errands/travel + photoshoot, casual/date keep
  // T-231 and sparse fallback stays non-empty. T-336 F-U6: party-family
  // least-bad fallbacks (concert/photoshoot) count too, and weight 4.5 ranks
  // coherent fallbacks clearly above the loud pair. T-343: a single-candidate
  // sparse probe (e.g. regen #83 pink+green+white only) has no coherent
  // alternative — it stays least-bad with this explicit clash note, never
  // dropped (T-102 F-B1).
  // T-340 F-V1: winter top + summer bottom — rank least-bad down + note.
  if (mixedSeasonWinterTopSummerBottom(items, occasion, tempC)) {
    penalty += 2.4;
    pushNote("a sweater with shorts mixes seasons");
  }
  // T-341 F-V2 + T-344: cold dry no-outerwear — rank least-bad down + honest
  // note; least-bad pass only and never in rain (rain has its own cover note;
  // T-337 pattern keeps normal-pass scoring untouched).
  if (
    leastBad &&
    !isRaining &&
    occasionFamily(occasion) !== "gym" &&
    tempC !== undefined &&
    tempC >= 5 &&
    tempC < 10 &&
    !items.some((g) => g.attrs.slot === "outerwear")
  ) {
    penalty += 1.6;
    pushNote("no coat for the cold");
  }
  // T-337 F-U7: mixed-season coherence — a knit/wool scarf with shorts or
  // linen/chiffon summer pieces ranks down in the least-bad pool with an
  // honest note; cold scarf + trousers stays clean; normal pass untouched.
  // T-333 yoga (gym family) owns scarf-at-yoga via its own gate/note;
  // skip mixed-season demotion there so the two don't double-penalize.
  if (leastBad && family !== "gym" && mixedSeasonScarf(items)) {
    penalty += 2.4;
    pushNote("a knit scarf with summer pieces mixes seasons");
  }
  if (
    leastBad &&
    (family === "errands" || family === "party") &&
    !(family === "errands" && tempC !== undefined && tempC >= 28) &&
    hasLeastBadLoudPair(items, occasion)
  ) {
    penalty += 4.5;
    pushNote(`loud complementary clash for ${occasionWords(occasion)}`);
  }
  if (family === "gym" || family === "beach") {
    for (const g of items) {
      if (
        g.attrs.formality > 2 &&
        (g.attrs.slot === "top" || g.attrs.slot === "bottom" || g.attrs.slot === "dress" || g.attrs.slot === "shoes")
      ) {
        penalty += (g.attrs.formality - 2) * 1.0;
        pushNote(`dressed-up pieces for ${occasionWords(occasion)}`);
      }
    }
    if (sneakerDrag) {
      penalty += 6.0;
      pushNote("sneakers drag a dressy body down");
    }
    if (hasTasteLoudPair(items, occasion)) {
      penalty += 3.5;
      pushNote(`loud complementary clash for ${occasionWords(occasion)}`);
    }
  }
  // T-323 F-T2: gym sandals + sun hat — penalty ranks least-bad + names it.
  if (family === "gym") {
    const gymShoes = items.find((g) => g.attrs.slot === "shoes");
    const gymShoeSub = (gymShoes?.attrs.subtype ?? "").trim().toLowerCase();
    if (gymShoeSub === "sandals" || gymShoeSub === "sandal") {
      penalty += 1.4;
      pushNote("not gym footwear");
    }
    if (
      items.some(
        (g) =>
          g.attrs.slot === "accessory" &&
          INDOOR_HAT_RE.test((g.attrs.subtype ?? "").trim().toLowerCase()),
      )
    ) {
      penalty += 1.0;
      pushNote("leave the hat at home");
    }
    // T-333 F-U3: yoga scarves + leather/suede shoes rank least-bad down.
    if (occasion === "yoga") {
      if (
        items.some(
          (g) =>
            g.attrs.slot === "accessory" &&
            (g.attrs.subtype ?? "").trim().toLowerCase() === "scarf",
        )
      ) {
        penalty += 1.4;
        pushNote("leave the scarf off the mat");
      }
      const shoesFab = gymShoes?.attrs.fabric;
      if (
        shoesFab &&
        shoesFab.confidence >= FABRIC_WEIGHT_MIN_CONF &&
        (shoesFab.class === "leather" || shoesFab.class === "suede")
      ) {
        penalty += 1.4;
        pushNote("not yoga footwear");
      }
    }
  }
  return { penalty, notes };
}

// ---------------------------------------------------------------------------
// 8b. Heat×formality scoring — T-084 F-O1/F-O5 (consensus redesign)
// ---------------------------------------------------------------------------

/**
 * Autumn-weight palette family — the seasonal colors that read wrong at
 * summer heat (Anay batch-01 #19/#21). Shared const so T-085/T-083's
 * conflict work derives from the same export (Wren's consensus point).
 */
export const AUTUMN_FAMILY: readonly ColorName[] = ["rust", "brown", "tan", "cream"];

/**
 * Heat×formality penalties (Anay batch-01 #34-36/#46-48). The consensus
 * call (Onyx tally, Wren + Sable concur): Anay said "shouldn't recommend,"
 * never "must never exist" — so violations carry a heavy penalty through
 * scoring (−0.6 per violated piece, enough to sink below clean alternatives
 * and reorder top-1s) instead of candidate rejection. Outdoor-scoped: the
 * structured/dark clauses are sun rules (#32's f4 dress at a summer party
 * is the desired look); material weight stays occasion-blind. Gym at ≥24°
 * stays casual+light.
 */
export function heatFormalityPenalty(
  items: Garment[],
  tempC: number,
  occasion: Occasion,
): { penalty: number; notes: string[] } {
  const notes: string[] = [];
  let penalty = 0;
  const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
  // T-097 F-N1: continuous temperature×formality curves instead of hard
  // gym>=24 / beach>=30 scopes. Gym starts above 20° (full by 24°), beach
  // ramps 22→28°.
  const gymHeat = clamp01((tempC - 20) / 4);
  const beachHeat = clamp01((tempC - 22) / 6);
  const family = occasionFamily(occasion);

  if (tempC >= 26) {
    const outdoor = family !== "party" && family !== "office" && family !== "date";
    for (const g of items) {
      const body = g.attrs.slot === "top" || g.attrs.slot === "bottom" || g.attrs.slot === "dress";
      if (body) {
        if (outdoor && g.attrs.formality >= 4) {
          penalty += TUNABLES.heatBody;
          if (!notes.includes("structured pieces at outdoor heat")) {
            notes.push("structured pieces at outdoor heat");
          }
        }
        if (g.attrs.material === "heavy") {
          penalty += TUNABLES.heatBody;
          if (!notes.includes("heavy fabric in the heat")) notes.push("heavy fabric in the heat");
        }
        // T-115: measured bulk from the silhouette profile — a puffer reads
        // hotter than its formality says. Ramps 0.75→1.0 fill; absent
        // silhouette (legacy items) scores exactly as before.
        const fill = g.attrs.silhouette?.fill;
        if (fill !== undefined && fill >= 0.75) {
          penalty += TUNABLES.heatBody * ((fill - 0.75) / 0.25);
          if (!notes.includes("bulky pieces in the heat")) notes.push("bulky pieces in the heat");
        }
        if (
          outdoor &&
          g.attrs.formality >= 3 &&
          (g.attrs.colors.includes("black") || g.attrs.colors.includes("navy"))
        ) {
          penalty += TUNABLES.heatBody;
          if (!notes.includes("dark structured pieces in the sun")) {
            notes.push("dark structured pieces in the sun");
          }
        }
      } else if (g.attrs.slot === "shoes" && g.attrs.material === "heavy") {
        penalty += TUNABLES.heatShoes;
        if (!notes.includes("heavy footwear in the heat")) {
          notes.push("heavy footwear in the heat");
        }
      }
    }
  }

  // T-090 per-slot beach ceiling, now on the beachHeat curve (full at 28°+).
  if (family === "beach" && beachHeat > 0) {
    for (const g of items) {
      const body = g.attrs.slot === "top" || g.attrs.slot === "bottom" || g.attrs.slot === "dress";
      if (body && g.attrs.formality > 2) {
        penalty += (g.attrs.slot === "top" ? 1.0 : 1.9) * beachHeat;
        if (g.attrs.colors.includes("black") || g.attrs.colors.includes("navy")) {
          penalty += 0.25 * beachHeat;
        }
        if (!notes.includes("dressed-up pieces at the beach")) {
          notes.push("dressed-up pieces at the beach");
        }
      }
      if (g.attrs.slot === "shoes" && g.attrs.formality >= 3) {
        penalty += 2.5 * beachHeat;
        if (!notes.includes("dressy shoes at the beach")) {
          notes.push("dressy shoes at the beach");
        }
      }
      if (g.attrs.slot === "accessory" && g.attrs.formality >= 3) {
        penalty += 0.5 * beachHeat;
        if (!notes.includes("a dressed-up accessory at the beach")) {
          notes.push("a dressed-up accessory at the beach");
        }
      }
    }
  }

  // T-090 per-slot gym ceiling on the gymHeat curve (full at 24°+, starts >20°).
  if (family === "gym" && gymHeat > 0) {
    for (const g of items) {
      const body = g.attrs.slot === "top" || g.attrs.slot === "bottom" || g.attrs.slot === "dress";
      if (body && (g.attrs.formality > 2 || g.attrs.material === "heavy")) {
        penalty += TUNABLES.gymBody * gymHeat;
        if (g.attrs.formality > 2) {
          penalty += (g.attrs.slot === "top" ? 0.6 : 1.2) * gymHeat;
          if (g.attrs.colors.includes("black") || g.attrs.colors.includes("navy")) {
            penalty += 0.6 * gymHeat;
          }
        }
        if (!notes.includes("dressed-up pieces at a hot gym")) {
          notes.push("dressed-up pieces at a hot gym");
        }
      }
      if (g.attrs.slot === "accessory" && g.attrs.formality >= 3) {
        penalty += TUNABLES.gymAccessory * gymHeat;
        if (!notes.includes("a dressed-up accessory at the gym")) {
          notes.push("a dressed-up accessory at the gym");
        }
      }
      if (g.attrs.slot === "shoes" && g.attrs.formality >= 3) {
        penalty += (TUNABLES.gymShoes + 2.6) * gymHeat;
        if (!notes.includes("dressy shoes for a workout")) {
          notes.push("dressy shoes for a workout");
        }
      }
    }
  }
  return { penalty, notes };
}
// ---------------------------------------------------------------------------
// 9. Occasion/subtype fit (t-shirt vs button-down, shorts vs trousers)
// ---------------------------------------------------------------------------

const OCCASION_SUBTYPES: Partial<Record<Occasion, Partial<Record<string, Set<string>>>>> = {
  gym: {
    top: new Set(["t-shirt", "tank top", "sweatshirt"]),
    bottom: new Set(["shorts", "joggers", "leggings"]),
    shoes: new Set(["sneakers", "running shoes"]),
  },
  beach: {
    top: new Set(["t-shirt", "tank top", "top"]),
    bottom: new Set(["shorts"]),
    shoes: new Set(["sandals", "sneakers"]),
  },
  office: {
    top: new Set(["button-down shirt", "sweater", "top"]),
    bottom: new Set(["trousers", "jeans", "skirt"]),
    shoes: new Set(["dress shoes", "flats", "heels"]),
  },
};

export const occasionRule: Rule = (items, rc) => {
  const table = OCCASION_SUBTYPES[occasionFamily(rc.context.occasion)];
  if (!table) return { score: 0, text: "Nothing here is occasion-locked." };
  const words = occasionWords(rc.context.occasion);

  let s = 0;
  const good: string[] = [];
  const bad: string[] = [];
  for (const g of items) {
    const allowed = table[g.attrs.slot];
    if (!allowed || !g.attrs.subtype) continue;
    if (allowed.has(g.attrs.subtype)) {
      s += 0.18;
      if (good.length < 2) good.push(g.attrs.subtype);
    } else {
      s -= 0.28;
      if (bad.length < 2) bad.push(g.attrs.subtype);
    }
  }
  s = Math.max(-0.7, Math.min(0.7, s));
  const text =
    good.length > 0
      ? `Built for ${words} — ${listWords(good)} fit right in.`
      : bad.length > 0
        ? `Not quite ${words} pieces.`
        : "Nothing here is occasion-locked.";
  return { score: s, text };
};

/** ["a", "b", "c"] → "a, b and c" for readable reason sentences. */
function listWords(items: string[]): string {
  if (items.length === 1) return items[0]!;
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

// ---------------------------------------------------------------------------
// Rule registry & weights
// ---------------------------------------------------------------------------

export interface EngineWeights {
  color: number;
  formality: number;
  silhouette: number;
  pattern: number;
  weather: number;
  rotation: number;
  preference: number;
  occasion: number;
  statement: number;
}

export const DEFAULT_WEIGHTS: EngineWeights = {
  color: 1.0,
  formality: 1.2,
  silhouette: 0.8,
  pattern: 0.6,
  weather: 0.9,
  rotation: 0.7,
  preference: 0.8,
  occasion: 1.0,
  statement: 0.4,
};

export const RULES: { name: string; weightKey: keyof EngineWeights; fn: Rule }[] = [
  { name: "color", weightKey: "color", fn: colorRule },
  { name: "formality", weightKey: "formality", fn: formalityRule },
  { name: "silhouette", weightKey: "silhouette", fn: silhouetteRule },
  { name: "pattern", weightKey: "pattern", fn: patternRule },
  { name: "weather", weightKey: "weather", fn: weatherRule },
  { name: "rotation", weightKey: "rotation", fn: rotationRule },
  { name: "preference", weightKey: "preference", fn: preferenceRule },
  { name: "occasion", weightKey: "occasion", fn: occasionRule },
  { name: "statement", weightKey: "statement", fn: statementRule },
];

// T-095: pair-coherence is a soft additive signal, not a weighted rule —
// garment embeddings are optional metadata (absent on pre-T-095 wardrobes),
// so it must not take a seat in the fixed rule registry. Applied directly
// in recommend() after the rule loop, silent (score 0) without embeddings.
// Centered: P(pair) calibrated on balanced co-worn-vs-random training, so
// 0.5 is neutral; ±0.2 at the extremes keeps this a reorder-nudge, not a
// gate.
export function coherenceAdjustment(items: Garment[]): { score: number; text?: string } {
  const res = pairCoherence(items);
  if (res.score === 0) return { score: 0 };
  return { score: (res.score - 0.5) * 0.4, text: res.text };
}
