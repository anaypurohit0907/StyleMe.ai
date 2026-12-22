/**
 * @styleme/schema — single source of truth for types shared between
 * the mobile app, the Cloudflare worker, and the ML export pipeline.
 *
 * Keep this package dependency-light (zod only). No side effects.
 */
import { z } from "zod";

// ---------------------------------------------------------------------------
// Slots & taxonomy
// ---------------------------------------------------------------------------

/** Functional slots an outfit must fill. */
export const SlotSchema = z.enum([
  "top",
  "bottom",
  "dress",
  "outerwear",
  "shoes",
  "accessory",
]);
export type Slot = z.infer<typeof SlotSchema>;

/** Curated 16-color palette. Deterministic CV maps to these names. */
export const ColorNameSchema = z.enum([
  "black",
  "white",
  "cream",
  "grey",
  "navy",
  "tan",
  "brown",
  "red",
  "orange",
  "yellow",
  "green",
  "teal",
  "blue",
  "purple",
  "pink",
  "rust",
]);
export type ColorName = z.infer<typeof ColorNameSchema>;

export const PatternSchema = z.enum([
  "solid",
  "striped",
  "check",
  "floral",
  "graphic",
  "animal",
  "other",
  // T-166: fashion-real pattern options (additive; legacy values unchanged).
  "plaid",
  "houndstooth",
  "paisley",
  "geometric",
  "camo",
  "tie-dye",
  "ombre",
  "color-block",
  "polka-dot",
  "abstract",
]);
export type Pattern = z.infer<typeof PatternSchema>;

export const FitSchema = z.enum([
  "slim",
  "regular",
  "relaxed",
  "oversized",
  // T-166: fashion-real fit options (additive; legacy values unchanged).
  "skin-tight",
  "tailored",
  "loose",
  "boxy",
  "wide-leg",
  "baggy",
]);
export type Fit = z.infer<typeof FitSchema>;

/** T-166: precise HSV color pick alongside the palette anchor (optional). */
export const ColorHsvSchema = z.object({
  /** Hue degrees 0..360. */
  h: z.number().min(0).max(360),
  /** Saturation 0..1. */
  s: z.number().min(0).max(1),
  /** Value / brightness 0..1. */
  v: z.number().min(0).max(1),
});
export type ColorHsv = z.infer<typeof ColorHsvSchema>;

/** 1 = street, 5 = formal. */
export const FormalitySchema = z.number().int().min(1).max(5);
export type Formality = z.infer<typeof FormalitySchema>;

export const SeasonSchema = z.enum(["warm", "cool", "all"]);
export type Season = z.infer<typeof SeasonSchema>;

/** Thermal weight proxy: light < 20C+ friendly, heavy < 12C needed. */
export const MaterialSchema = z.enum(["light", "medium", "heavy"]);
export type Material = z.infer<typeof MaterialSchema>;

/** Fine fabric classes (T-107); "__none__" = classifier refuses to read. */
export const FabricClassSchema = z.enum([
  "leather", "denim", "silk", "wool", "cotton", "suede",
  "knit", "lace", "velvet", "linen", "chiffon", "canvas", "__none__",
]);
export type FabricClass = z.infer<typeof FabricClassSchema>;

// ---------------------------------------------------------------------------
// Garment
// ---------------------------------------------------------------------------

export const GarmentAttrsSchema = z.object({
  slot: SlotSchema,
  colors: z.array(ColorNameSchema).min(1).max(3),
  /**
   * T-166: precise HSV picks parallel to `colors` (same order/length when
   * present). Engine rules still match on the palette anchor names; absent =
   * legacy behavior. Populated by the full-spectrum picker.
   */
  colorHsv: z.array(ColorHsvSchema).max(3).optional(),
  pattern: PatternSchema,
  fit: FitSchema,
  formality: FormalitySchema,
  season: SeasonSchema,
  material: MaterialSchema,
  /** Supervised subtype: t-shirt, button-down shirt, shorts, sneakers... */
  subtype: z.string().max(32).optional(),
  /** Optional free text the user typed ("my lucky blue shirt"). */
  nickname: z.string().max(64).optional(),
  /**
   * Continuous colorimetry (T-112) — classical-CV scores computed from the
   * garment's own pixels at tag time. All optional: absent = legacy behavior.
   * Ranges are 0..1 normalized unless noted.
   */
  /** Mean HSL saturation of garment pixels, slot-mass weighted. */
  chroma: z.number().min(0).max(1).optional(),
  /** Median CIELAB L* of the dominant cluster, normalized 0..1. */
  valueScore: z.number().min(0).max(1).optional(),
  /** Continuous warmth: S-weighted circular hue-arc distance to the warm arc (330-60°), 0=cool .. 1=warm. */
  warmth: z.number().min(0).max(1).optional(),
  /** Neutrality: 1 - (chroma × extreme-value penalty). 1 = goes-with-everything. */
  neutrality: z.number().min(0).max(1).optional(),
  /** Vibrancy index: chroma × slot mass — measured "pop". */
  vibrancy: z.number().min(0).max(1).optional(),
  /**
   * Fine fabric class (T-107) — GLCM+HSV classical-texture classifier
   * (packages/engine/src/fabric.ts; pure-TS, no ONNX). Absent on legacy
   * items = engine no-op; auto-labels apply a confidence floor.
   */
  fabric: z
    .object({
      /** "__none__" = no strong fabric read (classifier refuses). */
      class: FabricClassSchema,
      /** Softmax confidence 0..1. */
      confidence: z.number().min(0).max(1),
    })
    .optional(),
  /**
   * Silhouette profile from the capture mask (T-115) — one classical-CV
   * primitive serving volume/length/waist/shape dimensions. Absent on
   * legacy items = engine no-op.
   */
  silhouette: z
    .object({
      /** Mask fill within its bbox: puffer ≈0.9, woven shirt ≈0.4 — bulk proxy. */
      fill: z.number().min(0).max(1),
      /** Mask bbox aspect (h/w) — length-class proxy within a slot. */
      aspect: z.number().min(0).max(10),
      /** Narrowest-row position ÷ mask height (0=shoulder end, 1=other); null = no waist break. */
      waistAt: z.number().min(0).max(1).nullable(),
      /** Widths at 25/50/75% of mask height ÷ max width — shape-class proxy (A-line/boxy/sheath). */
      widths: z.tuple([z.number().min(0).max(1), z.number().min(0).max(1), z.number().min(0).max(1)]),
      /**
       * T-148 D8: mask area as a fraction of the full frame (0..1). Optional so
       * T-115-era silhouettes stay valid; absent = no coverage/length read.
       */
      coverage: z.number().min(0).max(1).optional(),
    })
    .optional(),
  /**
   * Accessory statement mass (T-150, D17) — cutout area × chroma, 0..1.
   * A chunky bright necklace reads ~0.5+, a slim dark watch ~0.05. Absent
   * on legacy items and non-accessories = engine no-op. Sheen factor
   * deferred per the T-149 documented negative.
   */
  statement: z.number().min(0).max(1).optional(),
  /**
   * Denim wash read (T-153 D15) — computed only when the fabric head
   * reads `denim` (legacy/no-denim items = engine no-op). Classical CV:
   * median-V band on garment pixels with background exclusion (validated
   * on 937 real crops — see fabric.ts denimRead). Absent = engine no-op.
   */
  denim: z
    .object({
      /** Indigo wash band (T-153 D15; real-crop validated: light-precision 86%). */
      wash: z.enum(["dark", "medium", "light"]),
    })
    .optional(),
});
export type GarmentAttrs = z.infer<typeof GarmentAttrsSchema>;

export const GarmentStatusSchema = z.enum(["available", "in_use", "in_wash", "retired"]);
export type GarmentStatus = z.infer<typeof GarmentStatusSchema>;

/** A single user override of an auto-tag field. Latest `at` wins. */
export const CorrectionSchema = z.object({
  field: z.enum([
    "slot",
    "colors",
    "colorHsv",
    "pattern",
    "fit",
    "formality",
    "season",
    "material",
    "subtype",
    "nickname",
    "fabric",
  ]),
  from: z.string().max(64),
  to: z.string().max(64),
  at: z.number(),
});
export type Correction = z.infer<typeof CorrectionSchema>;

/** Onboarding answers — free-form but bounded; stored once at registration. */
export const OnboardingSchema = z
  .record(
    z.string().max(32),
    z.union([z.string().max(256), z.number(), z.boolean(), z.array(z.string().max(64)).max(16)]),
  )
  .refine((o) => Object.keys(o).length <= 12, { message: "too many onboarding keys" });
export type Onboarding = z.infer<typeof OnboardingSchema>;

export const GarmentSchema = z.object({
  /** Client-generated (e.g. `g_<base36ts>`); also "+"-joined in pickedId, so no "+" allowed. */
  id: z.string().min(1).max(64).regex(/^[A-Za-z0-9_-]+$/, "id: [A-Za-z0-9_-] only"),
  attrs: GarmentAttrsSchema,
  status: GarmentStatusSchema.default("available"),
  /** Original camera photo, kept for re-segmentation. */
  originalRef: z.string().max(512).optional(),
  /** 512-d mobileclip embedding (base64) for novelty + future search. Optional in MVP. */
  embedding: z.string().max(4096).optional(),
  /** Local file ref on the device; R2 key when backed up. */
  photoRef: z.string().max(512),
  addedAt: z.number(),
  /** Last worn epoch ms, null if never. Drives rotation cooldowns. */
  lastWornAt: z.number().nullable().default(null),
  /** User corrections to auto-tags: { field, from, to, at } — flywheel data. */
  corrections: z.array(CorrectionSchema).default([]),
});
export type Garment = z.infer<typeof GarmentSchema>;

// ---------------------------------------------------------------------------
// Context & occasions
// ---------------------------------------------------------------------------

/**
 * T-167: fine-grained occasion taxonomy. Every key maps to one of the seven
 * original engine families (below) so formality bands, taste gates and
 * occasion-specific rules generalize without duplicating logic per occasion.
 */
export const OCCASION_KEYS = [
  "office",
  "work",
  "work-from-home",
  "interview",
  "presentation",
  "client-meeting",
  "casual-friday",
  "funeral",
  "date",
  "coffee",
  "brunch",
  "date-night",
  "party",
  "night-out",
  "club",
  "wedding",
  "concert",
  "festival",
  "photoshoot",
  "beach",
  "pool",
  "errands",
  "travel",
  "airport",
  "gym",
  "yoga",
  "run",
  "hiking",
  "casual",
  "day-out",
  "stay-home",
  "sick-day",
  "rainy-day",
] as const;
export const OccasionSchema = z.enum(OCCASION_KEYS);
export type Occasion = z.infer<typeof OccasionSchema>;

export const OccasionFamilySchema = z.enum([
  "office",
  "date",
  "party",
  "beach",
  "errands",
  "gym",
  "casual",
]);
export type OccasionFamily = z.infer<typeof OccasionFamilySchema>;

/** Fine occasion → behavioral family. The seven original occasions map to themselves. */
export const OCCASION_FAMILY: Record<Occasion, OccasionFamily> = {
  office: "office",
  work: "office",
  "work-from-home": "casual",
  interview: "office",
  presentation: "office",
  "client-meeting": "office",
  "casual-friday": "casual",
  funeral: "office",
  date: "date",
  coffee: "date",
  brunch: "date",
  "date-night": "date",
  party: "party",
  "night-out": "party",
  club: "party",
  wedding: "party",
  concert: "party",
  festival: "casual",
  photoshoot: "party",
  beach: "beach",
  pool: "beach",
  errands: "errands",
  travel: "errands",
  airport: "errands",
  gym: "gym",
  yoga: "gym",
  run: "gym",
  hiking: "gym",
  casual: "casual",
  "day-out": "casual",
  "stay-home": "casual",
  "sick-day": "casual",
  "rainy-day": "casual",
};

export function occasionFamily(occasion: Occasion): OccasionFamily {
  return OCCASION_FAMILY[occasion];
}

/**
 * T-160 (D1): style register — the outfit-level "vibe" read, orthogonal to
 * formality (a tracksuit is f2 and reads athleisure; a blazer-less tee at
 * the office is street/workwear, not just casual).
 */
export const StyleRegisterSchema = z.enum([
  "workwear",
  "street",
  "athleisure",
  "evening",
  "boho",
  "minimal",
  "heritage",
]);
export type StyleRegister = z.infer<typeof StyleRegisterSchema>;

export const MoodSchema = z.enum(["high", "chill", "focused", "tired", "none"]);
export type Mood = z.infer<typeof MoodSchema>;

export const WeatherContextSchema = z.object({
  /** Physical bounds — anything outside is a client bug or an attack. */
  tempC: z.number().min(-60).max(60),
  isRaining: z.boolean(),
});
export type WeatherContext = z.infer<typeof WeatherContextSchema>;

export const RecommendContextSchema = z.object({
  occasion: OccasionSchema,
  mood: MoodSchema.default("none"),
  weather: WeatherContextSchema,
  /** Epoch ms. Determinism anchor for exploration seeds. */
  now: z.number(),
});
export type RecommendContext = z.infer<typeof RecommendContextSchema>;

// ---------------------------------------------------------------------------
// Recommendation
// ---------------------------------------------------------------------------

export const RuleReasonSchema = z.object({
  rule: z.string(),
  /** Signed contribution to the score. */
  score: z.number(),
  /** Human-readable explanation, tone-agnostic. */
  text: z.string(),
});
export type RuleReason = z.infer<typeof RuleReasonSchema>;

export const ScoredOutfitSchema = z.object({
  /** Engine legitimately emits dress+shoes outfits (2 ids) on warm days. */
  garmentIds: z.array(z.string()).min(2).max(6),
  score: z.number(),
  reasons: z.array(RuleReasonSchema),
});
export type ScoredOutfit = z.infer<typeof ScoredOutfitSchema>;

export const RecommendResponseSchema = z.object({
  outfits: z.array(ScoredOutfitSchema).min(1),
  /** Context snapshot used, for debug/learn. */
  context: RecommendContextSchema,
  ts: z.number(),
});
export type RecommendResponse = z.infer<typeof RecommendResponseSchema>;

// ---------------------------------------------------------------------------
// Learning signals
// ---------------------------------------------------------------------------

export const LearnEventSchema = z.object({
  /** garmentIds of each outfit offered, in offer order. */
  suggestedIds: z.array(z.array(z.string().min(1).max(64)).min(1).max(6)).max(20),
  /**
   * "+"-joined garmentId string of the picked outfit (same shape the
   * client received in the suggestion), or null if the user dismissed
   * everything ("not today" — no negative signal is taken).
   */
  pickedId: z.string().max(512).nullable(),
  context: RecommendContextSchema,
  ts: z.number(),
  /**
   * Client queue job id. Delivery is at-least-once: if the app dies after
   * the worker accepts the event but before the queue forgets it, the retry
   * carries the same jobId and the worker skips the double-apply.
   * Absent on old clients — those sends stay last-write-wins.
   */
  jobId: z.string().min(8).max(64).optional(),
});
export type LearnEvent = z.infer<typeof LearnEventSchema>;

/**
 * Sync-boundary caps — single source of truth (T-218). The mobile app
 * imports these so it ships laundry events and wardrobe snapshots in
 * chunks no larger than what the schemas accept; before, the numbers were
 * re-typed by hand in both packages — one schema edit away from the worker
 * 400ing every event and the sync queue stalling silently.
 */
export const LAUNDRY_MAX_IDS = 100;
export const WARDROBE_SYNC_CAP = 500;

export const LaundryEventSchema = z.object({
  garmentIds: z.array(z.string().min(1).max(64)).min(1).max(LAUNDRY_MAX_IDS),
  event: z.enum(["in_wash", "washed"]),
  /** When washed=true: available_at. When in_wash: expected back date (nullable). */
  expectedAvailableAt: z.number().nullable().default(null),
  ts: z.number(),
});
export type LaundryEvent = z.infer<typeof LaundryEventSchema>;

/**
 * T-168d: mask-correction flywheel payload (plan §7). The freehand editor
 * (T-168) ships each edited cutout as a (model-output, human-correction)
 * pair — the u2netp probability grid and the user's edited mask, both
 * packed as 8-bit grayscale PNGs (base64) on the model's 320×320 grid.
 *
 * MASKS ONLY — never photo pixels (design constraint: the worker stores
 * attributes + embeddings, never photos). A 320² stored-deflate grayscale
 * PNG is ~103 KB → ~138 KB base64; the caps below enforce the 320² grid
 * (a 512² grid would be ~4× larger) and reject junk before parse cost.
 */
export const MaskEditEventSchema = z.object({
  /** garment id the mask belongs to (cutouts/<id>.png). */
  imageId: z.string().min(1).max(64),
  /** u2netp 320² probability grid (min-max normalized), 8-bit gray PNG b64. */
  probB64: z.string().min(1).max(256_000),
  /** user's edited 320² binary mask (0/255), 8-bit gray PNG b64. */
  maskB64: z.string().min(1).max(256_000),
  nStrokes: z.number().int().min(0).max(10_000),
  editMs: z.number().int().min(0).max(3_600_000),
  source: z.literal("t168_freehand"),
  ts: z.number(),
});
export type MaskEditEvent = z.infer<typeof MaskEditEventSchema>;

export const WardrobeSyncSchema = z.object({
  /** Caps keep one request from shipping an entire D1 row budget. */
  upserts: z.array(GarmentSchema).max(WARDROBE_SYNC_CAP),
  deletions: z.array(z.string().min(1).max(64)).max(WARDROBE_SYNC_CAP),
  ts: z.number(),
});
export type WardrobeSync = z.infer<typeof WardrobeSyncSchema>;

// ---------------------------------------------------------------------------
// Preference vector (learned)
// ---------------------------------------------------------------------------

export const PreferenceVectorSchema = z.object({
  /** color -> affinity in [-1, 1] */
  colors: z.record(z.string(), z.number()).default({}),
  /** pattern -> affinity in [-1, 1] */
  patterns: z.record(z.string(), z.number()).default({}),
  /** fit -> affinity in [-1, 1] */
  fits: z.record(z.string(), z.number()).default({}),
  /** formality drift: user's center of gravity, 1..5 */
  formalityCenter: z.number().min(1).max(5).default(3),
  /** How much the user likes mixing patterns (0..1). */
  patternMixing: z.number().min(0).max(1).default(0),
  /** Personal hard rules from long-press "never mix" in the why panel. */
  neverMix: z
    .array(z.object({ colorA: ColorNameSchema, colorB: ColorNameSchema }))
    .default([]),
  /** Number of pick events observed (confidence). */
  n: z.number().int().min(0).default(0),
});
export type PreferenceVector = z.infer<typeof PreferenceVectorSchema>;

export function emptyPreference(): PreferenceVector {
  return PreferenceVectorSchema.parse({
    n: 0,
  });
}

// ---------------------------------------------------------------------------
// Tone / persona
// ---------------------------------------------------------------------------

export const ToneProfileSchema = z.object({
  /** Which slang bank: genz | millennial | classic | none */
  bank: z.enum(["genz", "millennial", "classic", "none"]).default("none"),
  /** 0..1 intensity — how often slang swaps happen. */
  intensity: z.number().min(0).max(1).default(0.5),
});
export type ToneProfile = z.infer<typeof ToneProfileSchema>;
