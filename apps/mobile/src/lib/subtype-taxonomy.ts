/**
 * T-166: garment subtype vocabulary for the searchable tag-editor picker.
 *
 * The primary vocabulary is the T-162 v2 classifier's 16-class floor list
 * (`MODEL_SUBTYPE_LABELS`, from `ml/experiments/subtype_v2_train.py`) so the
 * editor and the model speak ONE set — model-predictable classes rank first
 * and are labelled "model". A broader fashion vocabulary follows as extended
 * suggestions, and the persisted `subtype` stays a free string (max 32), so
 * anything the user types is still accepted.
 */
import type { Slot } from "@styleme/schema";

export type SubtypeGroup = "tops" | "bottoms" | "dresses" | "outerwear" | "shoes" | "accessories";

export interface SubtypeOption {
  label: string;
  slot: Slot;
  /** Tiny category hint shown beside the name ("Hoodie · tops"). */
  group: SubtypeGroup;
  /** True when the T-162 v2 subtype model can emit this label directly. */
  model: boolean;
}

/** T-162 harvest floor list (>=500 crops): the v2 model's canonical label set. */
export const MODEL_SUBTYPE_LABELS = [
  "dress",
  "trousers",
  "t-shirt",
  "jacket",
  "sweater",
  "skirt",
  "heel",
  "button-down shirt",
  "casual shoe",
  "coat",
  "sandal",
  "shorts",
  "sneaker",
  "kurta",
  "jeans",
  "blouse",
] as const;

/**
 * T-162 `store_as` alias map: canonical model label -> engine-compatible
 * stored string (applied by the tagger; editor options use the stored form so
 * the picker, model output, and engine rule sets all agree).
 */
export const SUBTYPE_STORE_AS: Record<string, string> = {
  sneaker: "sneakers",
  heel: "heels",
  boot: "boots",
  sandal: "sandals",
  "casual shoe": "casual shoes",
  "midi/maxi dress": "dress",
};

const MODEL_STORED: ReadonlySet<string> = new Set(
  MODEL_SUBTYPE_LABELS.map((l) => SUBTYPE_STORE_AS[l] ?? l),
);

const RAW: Omit<SubtypeOption, "model">[] = [
  // Current shipped 8 + core tops
  { label: "button-down shirt", slot: "top", group: "tops" },
  { label: "t-shirt", slot: "top", group: "tops" },
  { label: "sweater", slot: "top", group: "tops" },
  { label: "tank top", slot: "top", group: "tops" },
  { label: "trousers", slot: "bottom", group: "bottoms" },
  { label: "shorts", slot: "bottom", group: "bottoms" },
  { label: "skirt", slot: "bottom", group: "bottoms" },
  { label: "dress", slot: "dress", group: "dresses" },
  // T-162 model classes not in the shipped 8 (stored via store_as aliases)
  { label: "heels", slot: "shoes", group: "shoes" },
  { label: "casual shoes", slot: "shoes", group: "shoes" },
  { label: "sandals", slot: "shoes", group: "shoes" },
  { label: "sneakers", slot: "shoes", group: "shoes" },
  { label: "kurta", slot: "top", group: "tops" },
  { label: "blouse", slot: "top", group: "tops" },
  { label: "jeans", slot: "bottom", group: "bottoms" },
  { label: "jacket", slot: "outerwear", group: "outerwear" },
  { label: "coat", slot: "outerwear", group: "outerwear" },
  // Extended fashion vocabulary (searchable + free text; not model labels)
  { label: "hoodie", slot: "top", group: "tops" },
  { label: "sweatshirt", slot: "top", group: "tops" },
  { label: "cardigan", slot: "top", group: "tops" },
  { label: "turtleneck", slot: "top", group: "tops" },
  { label: "v-neck", slot: "top", group: "tops" },
  { label: "crewneck", slot: "top", group: "tops" },
  { label: "polo", slot: "top", group: "tops" },
  { label: "crop top", slot: "top", group: "tops" },
  { label: "camisole", slot: "top", group: "tops" },
  { label: "bodysuit", slot: "top", group: "tops" },
  { label: "flannel", slot: "top", group: "tops" },
  { label: "chambray", slot: "top", group: "tops" },
  { label: "tunic", slot: "top", group: "tops" },
  { label: "puffer vest", slot: "top", group: "tops" },
  { label: "skinny jeans", slot: "bottom", group: "bottoms" },
  { label: "bootcut jeans", slot: "bottom", group: "bottoms" },
  { label: "wide-leg pants", slot: "bottom", group: "bottoms" },
  { label: "chinos", slot: "bottom", group: "bottoms" },
  { label: "cargo pants", slot: "bottom", group: "bottoms" },
  { label: "joggers", slot: "bottom", group: "bottoms" },
  { label: "sweatpants", slot: "bottom", group: "bottoms" },
  { label: "track pants", slot: "bottom", group: "bottoms" },
  { label: "leggings", slot: "bottom", group: "bottoms" },
  { label: "overalls", slot: "bottom", group: "bottoms" },
  { label: "bermuda shorts", slot: "bottom", group: "bottoms" },
  { label: "denim shorts", slot: "bottom", group: "bottoms" },
  { label: "pleated skirt", slot: "bottom", group: "bottoms" },
  { label: "pencil skirt", slot: "bottom", group: "bottoms" },
  { label: "midi skirt", slot: "bottom", group: "bottoms" },
  { label: "maxi skirt", slot: "bottom", group: "bottoms" },
  { label: "kilt", slot: "bottom", group: "bottoms" },
  { label: "wrap dress", slot: "dress", group: "dresses" },
  { label: "slip dress", slot: "dress", group: "dresses" },
  { label: "sundress", slot: "dress", group: "dresses" },
  { label: "maxi dress", slot: "dress", group: "dresses" },
  { label: "midi dress", slot: "dress", group: "dresses" },
  { label: "mini dress", slot: "dress", group: "dresses" },
  { label: "jumpsuit", slot: "dress", group: "dresses" },
  { label: "kaftan", slot: "dress", group: "dresses" },
  { label: "kimono", slot: "dress", group: "dresses" },
  { label: "saree", slot: "dress", group: "dresses" },
  { label: "blazer", slot: "outerwear", group: "outerwear" },
  { label: "bomber", slot: "outerwear", group: "outerwear" },
  { label: "denim jacket", slot: "outerwear", group: "outerwear" },
  { label: "trench coat", slot: "outerwear", group: "outerwear" },
  { label: "parka", slot: "outerwear", group: "outerwear" },
  { label: "puffer", slot: "outerwear", group: "outerwear" },
  { label: "vest", slot: "outerwear", group: "outerwear" },
  { label: "running shoes", slot: "shoes", group: "shoes" },
  { label: "dress shoes", slot: "shoes", group: "shoes" },
  { label: "loafers", slot: "shoes", group: "shoes" },
  { label: "oxford shoes", slot: "shoes", group: "shoes" },
  { label: "derby shoes", slot: "shoes", group: "shoes" },
  { label: "chelsea boots", slot: "shoes", group: "shoes" },
  { label: "ankle boots", slot: "shoes", group: "shoes" },
  { label: "knee boots", slot: "shoes", group: "shoes" },
  { label: "ballet flats", slot: "shoes", group: "shoes" },
  { label: "espadrilles", slot: "shoes", group: "shoes" },
  { label: "mules", slot: "shoes", group: "shoes" },
  { label: "slides", slot: "shoes", group: "shoes" },
  { label: "slingback", slot: "shoes", group: "shoes" },
  { label: "stilettos", slot: "shoes", group: "shoes" },
  { label: "wedges", slot: "shoes", group: "shoes" },
  { label: "belt", slot: "accessory", group: "accessories" },
  { label: "hat", slot: "accessory", group: "accessories" },
  { label: "cap", slot: "accessory", group: "accessories" },
  { label: "scarf", slot: "accessory", group: "accessories" },
  { label: "bag", slot: "accessory", group: "accessories" },
  { label: "tote", slot: "accessory", group: "accessories" },
  { label: "sunglasses", slot: "accessory", group: "accessories" },
  { label: "watch", slot: "accessory", group: "accessories" },
  { label: "necklace", slot: "accessory", group: "accessories" },
  { label: "earrings", slot: "accessory", group: "accessories" },
];

export const SUBTYPE_OPTIONS: readonly SubtypeOption[] = RAW.map((o) => ({
  ...o,
  model: MODEL_STORED.has(o.label),
}));

export function subtypeHint(o: SubtypeOption): string {
  return `${o.label} · ${o.model ? "model" : o.group}`;
}

export function isKnownSubtype(label: string): boolean {
  const l = label.trim().toLowerCase();
  return SUBTYPE_OPTIONS.some((o) => o.label === l);
}

/**
 * Rank options for a search query. Empty query = slot-matched model classes
 * first, then slot-matched extended, other model classes, other extended.
 * Query matches exact > prefix > word-prefix > substring, with a bonus for
 * the current slot and for T-162 model labels.
 */
export function searchSubtypes(query: string, slot?: Slot, limit = 14): SubtypeOption[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    const key = (o: SubtypeOption) => (slot && o.slot === slot ? 0 : 2) + (o.model ? 0 : 1);
    return [...SUBTYPE_OPTIONS].sort((a, b) => key(a) - key(b)).slice(0, limit);
  }
  const scored: { o: SubtypeOption; rank: number }[] = [];
  for (const o of SUBTYPE_OPTIONS) {
    const l = o.label.toLowerCase();
    let rank = 99;
    if (l === q) rank = 0;
    else if (l.startsWith(q)) rank = 1;
    else if (l.split(/[\s-]+/).some((w) => w.startsWith(q))) rank = 2;
    else if (l.includes(q)) rank = 3;
    if (rank === 99) continue;
    if (slot && o.slot === slot) rank -= 0.5;
    if (o.model) rank -= 0.75;
    scored.push({ o, rank });
  }
  scored.sort((a, b) => a.rank - b.rank || a.o.label.localeCompare(b.o.label));
  return scored.slice(0, limit).map((x) => x.o);
}
