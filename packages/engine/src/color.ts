/**
 * Color theory core. First principles, no ML.
 *
 * 16 curated palette names (see @styleme/schema) with HSL anchors.
 * 7 of them behave as NEUTRALS in style rules (black, white, cream,
 * grey, navy, tan, brown) — navy/tan/brown are "power neutrals" per
 * standard styling doctrine.
 */
import { occasionFamily, type ColorName, type Occasion } from "@styleme/schema";
import { TUNABLES } from "./tunables";

export interface ColorDef {
  name: ColorName;
  /** Hue in degrees (0..360). Meaningless for achromatic. */
  h: number;
  /** Saturation 0..1. */
  s: number;
  /** Lightness 0..1. */
  l: number;
  /** True when the color anchors a palette instead of competing in it. */
  neutral: boolean;
  /** Warm/cool temperature. Neutrals default cool but are exempt. */
  temp: "warm" | "cool";
}

export const PALETTE: Record<ColorName, ColorDef> = {
  black: { name: "black", h: 0, s: 0, l: 0.06, neutral: true, temp: "cool" },
  white: { name: "white", h: 0, s: 0, l: 0.97, neutral: true, temp: "cool" },
  cream: { name: "cream", h: 45, s: 0.55, l: 0.92, neutral: true, temp: "warm" },
  grey: { name: "grey", h: 0, s: 0, l: 0.5, neutral: true, temp: "cool" },
  navy: { name: "navy", h: 220, s: 0.6, l: 0.2, neutral: true, temp: "cool" },
  tan: { name: "tan", h: 35, s: 0.45, l: 0.65, neutral: true, temp: "warm" },
  brown: { name: "brown", h: 25, s: 0.4, l: 0.3, neutral: true, temp: "warm" },
  red: { name: "red", h: 0, s: 0.75, l: 0.45, neutral: false, temp: "warm" },
  orange: { name: "orange", h: 28, s: 0.8, l: 0.55, neutral: false, temp: "warm" },
  yellow: { name: "yellow", h: 48, s: 0.85, l: 0.55, neutral: false, temp: "warm" },
  green: { name: "green", h: 130, s: 0.45, l: 0.38, neutral: false, temp: "cool" },
  teal: { name: "teal", h: 185, s: 0.55, l: 0.35, neutral: false, temp: "cool" },
  blue: { name: "blue", h: 215, s: 0.7, l: 0.45, neutral: false, temp: "cool" },
  purple: { name: "purple", h: 270, s: 0.45, l: 0.42, neutral: false, temp: "cool" },
  pink: { name: "pink", h: 340, s: 0.6, l: 0.7, neutral: false, temp: "warm" },
  rust: { name: "rust", h: 18, s: 0.6, l: 0.42, neutral: false, temp: "warm" },
};

/**
 * The single source of truth for which palette entries behave as neutrals
 * (black, white, cream, grey, navy, tan, brown — the "power neutrals").
 * Import this everywhere instead of re-listing the seven names.
 */
export const NEUTRAL_COLORS: readonly ColorName[] = (Object.keys(PALETTE) as ColorName[]).filter(
  (c) => PALETTE[c]!.neutral,
);

export function isNeutral(c: ColorName): boolean {
  return PALETTE[c]?.neutral ?? false;
}

/** Circular hue distance in degrees, 0..180. */
export function hueDistance(a: ColorName, b: ColorName): number {
  const da = PALETTE[a]!;
  const db = PALETTE[b]!;
  if (da.s < 0.05 || db.s < 0.05) return 0;
  const d = Math.abs(da.h - db.h) % 360;
  return d > 180 ? 360 - d : d;
}

/**
 * Mass weight per slot: how much an item "talks" in an outfit.
 * A pair of shoes is an accent, a top is a statement.
 */
export const SLOT_MASS: Record<string, number> = {
  top: 1.0,
  bottom: 1.0,
  dress: 1.4,
  outerwear: 0.8,
  shoes: 0.4,
  accessory: 0.3,
};

/**
 * Assemble reason fragments into one human sentence.
 * Fragments are lowercase, comma-joined; first letter capitalized.
 */
export function reasonSentence(fragments: string[], fallback: string): string {
  if (fragments.length === 0) return fallback;
  const joined = fragments.join(", ");
  return `${joined.charAt(0).toUpperCase()}${joined.slice(1)}.`;
}

export interface ColorHarmonyResult {
  score: number;
  text: string;
  /** True when a personal neverMix rule was violated (hard). */
  neverMixViolation: [ColorName, ColorName] | null;
}

/**
 * Score the color story of an outfit.
 *
 * Principles (each contributes a labeled score):
 *  - ≤3 non-neutral colors (60-30-10). Soft cap: if the wardrobe simply
 *    has no neutrals, we relax to 4 instead of returning nothing.
 *  - Color temperature: warm-with-warm, cool-with-cool. Mixing is a
 *    small penalty, not a ban (denim + rust is a classic).
 *  - Complementary clash: high-mass items ~180° apart penalized; the
 *    same clash on an accent slot (shoes/belt) is a deliberate-pop bonus.
 *  - Tonal layering (same hue family across items) bonus.
 *  - All-neutral monochrome bonus.
 *
 * @param colors        All color names across the outfit's items.
 * @param slotByColor   For each color, the mass of the biggest item wearing it.
 * @param neverMix      Personal hard rules.
 * @param wardrobeHasNeutral  Does the user own any neutral item at all?
 */
/** T-085 conflict penalties — tuned against the learning A/B + uniqueness gates. */
const BLACK_BROWN_PENALTY = 0.3;
const NAVY_BLACK_PENALTY = 0.5;
const WARM_CLASH_PENALTY = TUNABLES.warmClash;
/** T-090 F-O4: pink+green is a loud complementary pair outside party/date. */
const LOUD_COMPLEMENT_PENALTY = 1.4;
/** T-097 F-N4: red accent pop over a cool chromatic base reads jarring. */
const RED_ACCENT_POP_PENALTY = 0.6;
/** T-090 F-O4: warm chromatic stack grounded in brown/tan accessories reads ketchup-mustard. */
const WARM_GROUNDED_STACK_PENALTY = 0.65;

/**
 * T-112 continuous colorimetry — measured per-item scores aggregated by
 * dominant color name. All fields optional: absent = legacy name-based logic.
 */
export interface ItemColorScores {
  /** Mean measured warmth of items wearing this color (0 cool .. 1 warm). */
  warmth?: number;
  /** Measured neutrality of items wearing this color (1 = reads neutral). */
  neutrality?: number;
  /** Measured vibrancy ("pop") of items wearing this color. */
  vibrancy?: number;
  /** Measured value/lightness of items wearing this color (0 dark .. 1 light). */
  valueScore?: number;
}

/** T-112: a hue-name chromatic color whose measured neutrality clears this reads as neutral. */
const MEASURED_NEUTRAL_CUTOFF = 0.75;
/** T-112: measured vibrancy that reads as a deliberate pop accent. */
const MEASURED_POP_VIBRANCY = 0.6;

export function colorHarmony(
  colors: ColorName[],
  slotByColor: Record<string, number>,
  neverMix: [ColorName, ColorName][] = [],
  wardrobeHasNeutral: boolean = true,
  occasion?: Occasion,
  cim?: Partial<Record<ColorName, ItemColorScores>>,
): ColorHarmonyResult {
  const unique = [...new Set(colors)] as ColorName[];
  let score = 0;
  const notes: string[] = [];

  // --- personal never-mix rules (hard) ---------------------------------
  for (const [a, b] of neverMix) {
    if (unique.includes(a) && unique.includes(b)) {
      return {
        score: -Infinity,
        text: `You asked us to never mix ${a} and ${b}.`,
        neverMixViolation: [a, b],
      };
    }
  }

  // --- 60-30-10: non-neutral count ---------------------------------------
  // T-112: a hue-name chromatic color can *measure* neutral (very low chroma)
  // — measured neutrality outranks the name list.
  const measuredNeutral = (c: ColorName) => (cim?.[c]?.neutrality ?? 0) >= MEASURED_NEUTRAL_CUTOFF;
  const chromatic = unique.filter((c) => !isNeutral(c) && !measuredNeutral(c));
  const maxChromatic = wardrobeHasNeutral ? 3 : 4;
  if (chromatic.length <= 2) {
    score += 1.0;
    notes.push(chromatic.length === 0 ? "a quiet monochrome anchor" : "the color count stays clean");
  } else if (chromatic.length === maxChromatic) {
    score += 0.55;
    notes.push("a full three-color palette, balanced 60-30-10");
  } else if (chromatic.length === maxChromatic + 1) {
    score -= 0.15;
    notes.push("the color count runs slightly busy");
  } else {
    score -= 0.4;
    notes.push("too many colors competing for attention");
  }

  // --- temperature mix ----------------------------------------------------
  const warm = chromatic.filter((c) => PALETTE[c]!.temp === "warm");
  const cool = chromatic.filter((c) => PALETTE[c]!.temp === "cool");
  if (warm.length > 0 && cool.length > 0) {
    // A single accent-side exception: if the minor temperature side has
    // low total mass (≤0.6), it reads as deliberate contrast.
    const warmMass = sumMass(warm, slotByColor);
    const coolMass = sumMass(cool, slotByColor);
    const minorMass = Math.min(warmMass, coolMass);
    if (minorMass <= 0.6) {
      score += 0.0; // neutral read, no penalty
      notes.push("a warm and cool mix held as an accent");
    } else {
      // T-112: scale the mix penalty by measured warmth — a muted mixed
      // palette (low warmth) reads softer than a vivid warm stack. Factor
      // 0.5..1.5 centered at warmth 0.5; absent scores = factor 1 (legacy).
      const warmthScores = warm.map((c) => cim?.[c]?.warmth).filter((x): x is number => x != null);
      const meanWarm = warmthScores.length > 0 ? warmthScores.reduce((s, x) => s + x, 0) / warmthScores.length : 0.5;
      const factor = 0.5 + meanWarm;
      score -= 0.15 * factor;
      notes.push("warm and cool tones mixing");
    }
  }

  // --- complementary clash (high mass vs high mass) ------------------------
  let clashing = false;
  let accentPop = false;
  for (let i = 0; i < chromatic.length; i++) {
    for (let j = i + 1; j < chromatic.length; j++) {
      const a = chromatic[i]!;
      const b = chromatic[j]!;
      const d = hueDistance(a, b);
      if (d >= 150 && d <= 210) {
        const massA = slotByColor[a] ?? 0;
        const massB = slotByColor[b] ?? 0;
        const minorMass = Math.min(massA, massB);
        if (minorMass >= 0.75) clashing = true;
        else accentPop = true;
      } else if (d >= 120 && d < 150) {
        // T-112: a near-complementary pair where the minor side *measures*
        // loud (high vibrancy) still reads as a deliberate pop — measured
        // loudness extends the pop band below the hue-distance threshold.
        const minor = (slotByColor[a] ?? 0) <= (slotByColor[b] ?? 0) ? a : b;
        if ((cim?.[minor]?.vibrancy ?? 0) >= MEASURED_POP_VIBRANCY) accentPop = true;
      }
    }
  }
  if (clashing) {
    score -= 0.25;
    notes.push("a loud complementary clash");
  } else if (accentPop) {
    // T-086: a warm accent pop over a fully cool core (red shoes over
    // teal/navy/green) reads jarring, not deliberate.
    const redAccent = chromatic.some(
      (c) => (slotByColor[c] ?? 0) < 0.75 && c === "red",
    );
    const core = chromatic.filter((c) => (slotByColor[c] ?? 0) >= 0.75);
    const coreAllCool = core.length > 0 && core.every((c) => PALETTE[c]!.temp === "cool");
    if (redAccent && coreAllCool) {
      score -= TUNABLES.accentPop;
      notes.push("an isolated warm pop over a cool base");
    } else {
      score += TUNABLES.accentPop;
      notes.push("a deliberate complementary pop");
    }
  }

  // T-097 F-N4: red accent pop (shoes/bag) over a cool chromatic base
  // (teal/navy, teal/green, sporty blue/grey) reads jarring.
  const redAccent = chromatic.some((c) => c === "red" && (slotByColor[c] ?? 0) < 0.75);
  const coolOther = chromatic.some(
    (c) => c !== "red" && PALETTE[c]!.temp === "cool",
  );
  if (redAccent && coolOther && (occasion === undefined || occasionFamily(occasion) !== "party")) {
    score -= RED_ACCENT_POP_PENALTY;
    if (!notes.some((n) => n.includes("isolated warm pop"))) {
      notes.push("an isolated warm pop over a cool base");
    }
  }
  // T-097 F-N4: red shoes over a pink core (pink dress + red shoes + brown
  // accessory, batch-02 #29) is a valentine-overload clash, not a pop.
  if (redAccent && chromatic.includes("pink")) {
    score -= RED_ACCENT_POP_PENALTY;
    notes.push("a red accent over a pink core reads as a clash");
  }
  // T-097 F-N4/N3: red shoes over an all-neutral f2 body at date/office read
  // as a sporty pop on a dressed occasion (batch-02 #41 borderline).
  if (
    redAccent &&
    !coolOther &&
    chromatic.length === 1 &&
    occasion !== undefined &&
    (occasionFamily(occasion) === "date" || occasionFamily(occasion) === "office")
  ) {
    score -= 0.5;
    notes.push("a red accent pop on a neutral base reads off for the occasion");
  }

  // --- tonal layering bonus -------------------------------------------------
  const hueFamilies = new Set(chromatic.map((c) => familyOf(c)));
  const sharedFamily = chromatic.length >= 2 && hueFamilies.size < chromatic.length;
  // T-112: measured value proximity (same lightness band) also reads as
  // tonal layering even across hue families — same bonus magnitude.
  const valueScores = chromatic
    .map((c) => cim?.[c]?.valueScore)
    .filter((x): x is number => x != null);
  const valueTonal =
    chromatic.length >= 2 &&
    valueScores.length === chromatic.length &&
    Math.max(...valueScores) - Math.min(...valueScores) <= 0.15;
  if (sharedFamily || valueTonal) {
    score += TUNABLES.tonalLayering;
    notes.push("tonal layering in the same family");
  }

  // --- all neutral -----------------------------------------------------------
  // T-085 F-O3: a *two-color* navy+black outfit is an accidental dark mismatch,
  // not a monochrome win — don't pay the all-neutral bonus for it. With a
  // third color (e.g. white/cream) it reads as deliberate contrast and keeps
  // the normal bonus (Sable's 2-color exception).
  // T-097 F-N5: navy+black recurrence — a core black piece + navy outerwear
  // still reads accidental unless a light contrast (white/cream) breaks it
  // up; a lone black accessory is not a black core.
  const blackMass = slotByColor["black"] ?? 0;
  const navyMass = slotByColor["navy"] ?? 0;
  const lightContrast = unique.includes("white") || unique.includes("cream");
  const navyBlack =
    unique.includes("navy") &&
    unique.includes("black") &&
    !lightContrast &&
    (unique.length === 2 || (blackMass >= 0.75 && navyMass >= 0.75));
  if (chromatic.length === 0 && unique.length > 0 && !navyBlack) {
    score += 0.15;
    notes.push("an all-neutral monochrome");
  }

  // --- neutral conflict (T-078 F1) ------------------------------------------
  // Black + brown is a classic clash; both are neutral so the all-neutral
  // bonus used to reward it. Penalise enough to outweigh the bonus.
  if (unique.includes("black") && unique.includes("brown")) {
    score -= BLACK_BROWN_PENALTY;
    notes.push("black and brown together");
  }
  if (navyBlack) {
    score -= NAVY_BLACK_PENALTY;
    notes.push("navy and black read as an accidental dark mismatch");
  }

  // --- warm clash families (T-085 F-O4) --------------------------------------
  // Ketchup-mustard (rust+yellow) and orange+red. Kept at WARM_CLASH_PENALTY:
  // stronger penalties or a multi-warm stack penalty regressed learning A/B
  // or the uniqueness gate (see T-085 log).
  const WARM_CLASH_PAIRS: [ColorName, ColorName][] = [
    ["rust", "yellow"],
    ["orange", "red"],
    ["rust", "red"], // T-108: batch-04 #49/#52 office warm-stack leak
  ];
  for (const [a, b] of WARM_CLASH_PAIRS) {
    if (unique.includes(a) && unique.includes(b)) {
      // T-108: rust+red sits at half the warm-clash penalty — full 0.3
      // broke the learning A/B gate (heavy 50299897656); 0.15 is the
      // tested ceiling candidate.
      score -= a === "rust" && b === "red" ? WARM_CLASH_PENALTY * 0.5 : WARM_CLASH_PENALTY;
      notes.push(`${a} and ${b} fight each other`);
    }
  }
  if (warm.length >= 3) {
    score -= TUNABLES.warmStack;
    notes.push("too many warm tones stacked");
  }
  if (
    ((occasion === undefined || occasionFamily(occasion) !== "party") ||
      (unique.includes("orange") && unique.includes("red"))) &&
    warm.length >= 2 &&
    (unique.includes("brown") || unique.includes("tan"))
  ) {
    score -= WARM_GROUNDED_STACK_PENALTY;
    notes.push("warm tones stacked over earthy neutrals");
  }
  // T-097 F-N4 (softened in sparse-wardrobe fix): loud complementary
  // families take a strong penalty, never disqualify. Party is the color-play
  // occasion; date allows all but teal+red (harsh enough to penalize there).
  if (occasion !== undefined && occasionFamily(occasion) !== "party") {
    const LOUD_PAIRS: [ColorName, ColorName][] = [
      ["pink", "green"],
      ["orange", "green"],
      ["yellow", "green"],
      ["teal", "red"],
    ];
    for (const [a, b] of LOUD_PAIRS) {
      if (occasionFamily(occasion) === "date" && !(a === "teal" && b === "red")) continue;
      if (unique.includes(a) && unique.includes(b)) {
        score -= LOUD_COMPLEMENT_PENALTY;
        notes.push(`${a} and ${b} read as a loud complementary clash`);
      }
    }
  }

  return {
    score,
    text: reasonSentence(notes, "A balanced palette."),
    neverMixViolation: null,
  };
}

/** Coarse hue family: 45° buckets around the wheel (achromatic → "neutral"). */
function familyOf(c: ColorName): string {
  const def = PALETTE[c]!;
  if (def.s < 0.05) return "neutral";
  return `${Math.round(def.h / 45) * 45}deg`;
}

function sumMass(colors: ColorName[], slotByColor: Record<string, number>): number {
  return colors.reduce((sum, c) => sum + (slotByColor[c] ?? 0), 0);
}
