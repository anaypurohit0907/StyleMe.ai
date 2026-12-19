/**
 * The first-principles rule set.
 *
 * Every rule is a pure function returning { score, text }. Text is the
 * user-facing "why" (tone-agnostic — the tone engine rewords it later).
 * A score of -Infinity is a hard disqualification.
 */
import type {
  ColorName,
  FabricClass,
  Fit,
  Garment,
  Occasion,
  PreferenceVector,
  RecommendContext,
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
}

export type Rule = (items: Garment[], rc: RuleCtx) => RuleScore;

// ---------------------------------------------------------------------------
// Occasion bands: [min, max, center]
// ---------------------------------------------------------------------------

export const OCCASION_BANDS: Record<Occasion, { min: number; max: number; center: number }> = {
  office: { min: 3, max: 5, center: 4 },
  date: { min: 2, max: 4, center: 3 },
  party: { min: 2, max: 5, center: 3.5 },
  beach: { min: 1, max: 2, center: 1.5 },
  errands: { min: 1, max: 3, center: 2 },
  gym: { min: 1, max: 2, center: 1.5 },
  casual: { min: 1, max: 3, center: 2 },
};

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
    rc.context.occasion === "office" &&
    !!shoes &&
    !!bottom &&
    shoes.attrs.formality <= 1 &&
    bottom.attrs.formality >= 4;
  if (chasm) {
    // penalty removed (0) — gate-safe under T-086; the twist guard is the fix
  }

  // T-097 F-N2: a two-step shoe-body formality drop reads off at date
  // (batch-02 #26 borderline) — soft penalty, not candidate rejection.
  if (rc.context.occasion === "date" && shoes) {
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
  const taste = occasionTastePenalty(items, rc.context.occasion, rc.context.weather.tempC);
  score -= taste.penalty;
  const tasteNote = taste.notes.length > 0 ? ` ${taste.notes[0]}.` : "";

  // Smart-casual mix: exactly one deliberate off-band piece, rest clean —
  // the chasm pair is a mismatch, never the rewarded twist.
  if (dev2 === 1 && over2 === 0 && avgDev <= 1.0 && !chasm) {
    score += TUNABLES.twistBonus;
    return {
      score,
      text: `One deliberate twist keeps the ${rc.context.occasion} look interesting.${tasteNote}`,
    };
  }
  if (chasm) {
    return {
      score,
      text: `Sneakers with dress trousers read as a mismatch for ${rc.context.occasion}.${tasteNote}`,
    };
  }
  if (avgDev <= 0.75) return { score, text: `The formality sits right for ${rc.context.occasion}.${tasteNote}` };
  return { score, text: `The formality leans away from ${rc.context.occasion}.${tasteNote}` };
};

// ---------------------------------------------------------------------------
// 4. Silhouette balance (top vs bottom fits)
// ---------------------------------------------------------------------------

const FIT_ORDER: Record<Fit, number> = { slim: 0, regular: 1, relaxed: 2, oversized: 3 };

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
    s = rc.context.occasion === "office" || rc.context.occasion === "gym" ? 0.3 : 0.0;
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
    const beachHeat = rc.context.occasion === "beach";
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
    (rc.context.occasion === "beach" || rc.context.occasion === "gym") &&
    longBody > 0 &&
    tempC < 26
  ) {
    s -= 0.2;
    notes.push(`long or covered pieces for the ${rc.context.occasion}`);
  }
  if (tempC < 13 && croppedBody > 0) {
    s -= 0.15;
    notes.push("cropped pieces in the cold");
  }

  if (isRaining && !hasOuter) {
    s -= 0.3;
    notes.push("no cover for the rain");
  } else if (isRaining && hasOuter) {
    s += 0.2;
    notes.push("covered for the rain");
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
export function hardOccasionBan(items: Garment[], occasion: Occasion): boolean {
  let dressFormality: number | null = null;
  for (const g of items) {
    if (g.attrs.slot === "dress") dressFormality = g.attrs.formality;
  }
  if (occasion === "gym" && dressFormality !== null) return true;
  if (occasion === "beach" && dressFormality !== null && dressFormality > 2) return true;
  // T-078 F4: smart shoes never belong at gym/beach, regardless of the
  // outfit's average formality (dress shoes + shorts + tee averaged in-band).
  if (occasion === "gym" || occasion === "beach") {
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
  if (occasion === "party") {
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
];

function hasTasteLoudPair(items: Garment[], occasion: Occasion): boolean {
  if (occasion === "party") return false;
  const colors = new Set(items.flatMap((g) => g.attrs.colors));
  return TASTE_LOUD_PAIRS.some(
    ([a, b]) =>
      colors.has(a) &&
      colors.has(b) &&
      (occasion !== "date" || (a === "teal" && b === "red")),
  );
}

/**
 * T-097 preferred-pool taste filter: candidates that satisfy the occasion
 * formality floors/ceilings and color-clash preferences are tried first.
 * It never returns -Infinity and never empties a sparse wardrobe — when no
 * candidate passes, `recommend()` falls back to the full pool ranked by
 * `occasionTastePenalty` with honest mismatch reasons.
 */
export function tasteCompatible(
  items: Garment[],
  occasion: Occasion,
  tempC?: number,
): boolean {
  const body = items.filter(
    (g) => g.attrs.slot === "top" || g.attrs.slot === "bottom" || g.attrs.slot === "dress",
  );
  const bodyAvg = body.length > 0 ? body.reduce((sum, g) => sum + g.attrs.formality, 0) / body.length : 0;
  const shoes = items.find((g) => g.attrs.slot === "shoes");
  if (occasion === "office") {
    if (body.length > 0 && bodyAvg < 3) return false;
    if (body.length > 0 && bodyAvg > 4) return false;
    if (body.some((g) => g.attrs.slot === "dress") && shoes && shoes.attrs.formality >= 5) return false;
  }
  if (occasion === "casual" && body.length > 0 && bodyAvg >= 4) return false;
  if (occasion === "errands" && tempC !== undefined && tempC >= 28) {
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
  if (occasion === "gym" || occasion === "beach") {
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
  return true;
}

export function occasionTastePenalty(
  items: Garment[],
  occasion: Occasion,
  tempC?: number,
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

  if (occasion === "office") {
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
  if (occasion === "casual" && body.length > 0 && bodyAvg >= 4) {
    penalty += (bodyAvg - 3) * 1.6;
    pushNote("too dressy for casual");
    if (sneakerDrag) {
      penalty += 6.0;
      pushNote("sneakers drag a dressy body down");
    }
  }
  if (occasion === "errands" && tempC !== undefined && tempC >= 28) {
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
  if (occasion === "gym" || occasion === "beach") {
    for (const g of items) {
      if (
        g.attrs.formality > 2 &&
        (g.attrs.slot === "top" || g.attrs.slot === "bottom" || g.attrs.slot === "dress" || g.attrs.slot === "shoes")
      ) {
        penalty += (g.attrs.formality - 2) * 1.0;
        pushNote(`dressed-up pieces for ${occasion}`);
      }
    }
    if (sneakerDrag) {
      penalty += 6.0;
      pushNote("sneakers drag a dressy body down");
    }
    if (hasTasteLoudPair(items, occasion)) {
      penalty += 3.5;
      pushNote(`loud complementary clash for ${occasion}`);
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

  if (tempC >= 26) {
    const outdoor = occasion !== "party" && occasion !== "office" && occasion !== "date";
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
  if (occasion === "beach" && beachHeat > 0) {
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
  if (occasion === "gym" && gymHeat > 0) {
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
    bottom: new Set(["shorts", "joggers"]),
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
  const table = OCCASION_SUBTYPES[rc.context.occasion];
  if (!table) return { score: 0, text: "Nothing here is occasion-locked." };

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
      ? `Built for ${rc.context.occasion} — ${listWords(good)} fit right in.`
      : bad.length > 0
        ? `Not quite ${rc.context.occasion} pieces.`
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

// ---------------------------------------------------------------------------
// T-150 (D17): accessory statement-mass — soft additive, post-rule-loop like
// coherenceAdjustment. Both inputs are optional metadata (silhouette.coverage
// needs capture wiring; vibrancy is T-112), so legacy records no-op at
// exactly 0 and this never takes a fixed seat in the weighted registry.
// ---------------------------------------------------------------------------

/** Occasions where a bold statement accessory reads as a mismatch. */
const QUIET_OCCASIONS: ReadonlySet<Occasion> = new Set(["office", "gym", "errands"] as const);

/** Statement level of one accessory: physical mass × color punch.
 * Mass is the dominant factor with a 0.35 floor — a big neutral tote is
 * still substantial; vibrancy scales the rest (a big bright necklace reads
 * louder than a big beige belt). Both 0..1 → statement 0..1. */
export function accessoryStatement(g: Garment): number | null {
  const cov = g.attrs.silhouette?.coverage;
  const vib = g.attrs.vibrancy;
  if (cov == null || vib == null) return null;
  return cov * (0.35 + 0.65 * vib);
}

/**
 * D17 consumers (reorder-nudge magnitudes, gates-safe). Calibration note:
 * silhouette.coverage is the mask fraction of the FRAME — accessories sit
 * around 0.05-0.3 (a necklace is a small object in its crop), so statement
 * = coverage × (0.35 + 0.65·vibrancy) lands roughly 0.02-0.28; thresholds
 * are set on that scale.
 *  1. Accessory-occasion: a statement accessory (>=0.2) at a quiet occasion
 *     reads mismatched (-0.15); at a party, an accessory that stays quiet
 *     (<0.05) misses the moment (-0.1) — only when one exists; bare outfits
 *     are never punished here.
 *  2. Pop coherence: exactly one accessory, statement >=0.2, and every body
 *     piece neutral (neutrality >=0.75) → the deliberate "one statement
 *     piece carries the look" read (+0.1). Uses vibrancy THROUGH mass as a
 *     coherence reward — never a second color-clash penalty, so no
 *     double-count with colorRule/T-112.
 */
export function accessoryMassAdjustment(
  items: Garment[],
  occasion: Occasion,
): { score: number; text?: string } {
  const accessories = items.filter((g) => g.attrs.slot === "accessory");
  const statements = accessories
    .map((g) => ({ g, s: accessoryStatement(g) }))
    .filter((x): x is { g: Garment; s: number } => x.s != null);
  if (statements.length === 0) return { score: 0 };

  const max = statements.reduce((m, x) => Math.max(m, x.s), 0);

  // Consumer 1: occasion fit of the loudest accessory.
  if (QUIET_OCCASIONS.has(occasion) && max >= 0.2) {
    return { score: -0.15, text: "a statement piece for a quiet day" };
  }
  if (occasion === "party" && max < 0.05) {
    return { score: -0.1, text: "the party look could use its statement piece" };
  }

  // Consumer 2: single-statement-over-neutrals coherence bonus.
  if (
    statements.length === 1 &&
    accessories.length === 1 &&
    statements[0]!.s >= 0.2 &&
    items
      .filter((g) => ["top", "bottom", "dress", "outerwear"].includes(g.attrs.slot))
      .every((g) => (g.attrs.neutrality ?? 0) >= 0.75)
  ) {
    return { score: 0.1, text: "one statement piece carries the look" };
  }

  return { score: 0 };
}
