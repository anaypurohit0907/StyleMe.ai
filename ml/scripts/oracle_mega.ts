/**
 * MEGA-PACK — full certification pack (Anay standing order): all 33 occasions × temp bands × rain/dry × 8 archetypes × dimensions + sparse probes.
 *
 * All 33 occasion keys across cold/cool/mild/warm/hot × rain/dry; 8 archetypes spanning workwear/pastel/active/coastal/evening/street/winter/boho; fabrics (velvet/silk/lace/leather/suede/knit/wool/denim/linen/chiffon/canvas), patterns, fits, accessories, sparse least-bad probes.
 * (pattern, fit, season, formality extremes) exercising the shipped stack:
 * Nightowl default, T-162 subtype v2, T-107/T-188 fabric weighting, T-265 ΔE
 * contrast, T-229 wave rules (heat/cold fabrics, gym, clash gate, navy+black,
 * indoor hats), T-246 sneaker gate, T-167 sandal cold fix.
 *
 * Judge-facing output omits engine score + reasons (blind judging); fallback
 * rows are marked `· least-bad` (F-B2 rubric).
 *
 *   npx vite-node ml/scripts/oracle_mega.ts
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { emptyPreference } from "@styleme/schema";
import type { Garment, GarmentAttrs, Occasion, Slot } from "@styleme/schema";
import { recommend } from "../../packages/engine/src";

const OUT = "docs/ORACLE_PACKS/mega-pack.md";

function g(
  id: string,
  slot: Slot,
  colors: GarmentAttrs["colors"],
  formality: GarmentAttrs["formality"],
  over: Partial<GarmentAttrs> = {},
): Garment {
  return {
    id,
    attrs: {
      slot,
      colors,
      pattern: "solid",
      fit: "regular",
      formality,
      season: "all",
      material: "medium",
      ...over,
    },
    status: "available",
    photoRef: `local://${id}`,
    addedAt: Date.UTC(2027, 2, 1),
    lastWornAt: null,
    corrections: [],
  };
}

const fab = (cls: "leather" | "denim" | "silk" | "wool" | "cotton" | "suede" | "knit" | "lace" | "velvet" | "linen" | "chiffon" | "canvas"): Partial<GarmentAttrs> => ({
  fabric: { class: cls, confidence: 0.9 },
});

export const ARCHETYPES: Array<{ name: string; blurb: string; wardrobe: Garment[] }> = [
  {
    name: "Mega Workwear",
    blurb: "Office capsule — blouses, knit, tailored trousers/skirt, heels/loafers/boots, blazer + wool coat, belt/bag, velvet/silk accents.",
    wardrobe: [
      g("m-w-top1", "top", ["white"], 4, { subtype: "blouse", fit: "tailored", ...fab("silk") }),
      g("m-w-top2", "top", ["navy"], 3, { subtype: "blouse", fit: "regular", ...fab("cotton") }),
      g("m-w-top3", "top", ["cream"], 3, { subtype: "sweater", fit: "slim", ...fab("knit") }),
      g("m-w-top4", "top", ["black"], 4, { subtype: "blouse", fit: "slim", ...fab("lace") }),
      g("m-w-bot1", "bottom", ["black"], 4, { subtype: "trousers", fit: "tailored", ...fab("wool") }),
      g("m-w-bot2", "bottom", ["grey"], 3, { subtype: "trousers", fit: "wide-leg", ...fab("wool") }),
      g("m-w-bot3", "bottom", ["navy"], 4, { subtype: "skirt", fit: "slim", ...fab("wool") }),
      g("m-w-bot4", "bottom", ["blue"], 2, { subtype: "jeans", fit: "relaxed", ...fab("denim") }),
      g("m-w-shoe1", "shoes", ["black"], 4, { subtype: "heels" }),
      g("m-w-shoe2", "shoes", ["black"], 3, { subtype: "loafers", ...fab("leather") }),
      g("m-w-shoe3", "shoes", ["black"], 4, { subtype: "boot", ...fab("leather") }),
      g("m-w-shoe4", "shoes", ["white"], 2, { subtype: "sneakers", ...fab("canvas") }),
      g("m-w-coat1", "outerwear", ["navy"], 4, { subtype: "blazer", fit: "tailored", ...fab("wool") }),
      g("m-w-coat2", "outerwear", ["tan"], 3, { subtype: "coat", fit: "tailored", ...fab("wool") }),
      g("m-w-acc1", "accessory", ["brown"], 3, { subtype: "belt", ...fab("leather") }),
      g("m-w-acc2", "accessory", ["black"], 3, { subtype: "bag", ...fab("leather") }),
      g("m-w-dress1", "dress", ["red"], 4, { subtype: "dress", fit: "slim", ...fab("velvet") }),
    ],
  },
  {
    name: "Mega Pastel",
    blurb: "Pastel/pattern wardrobe — floral/striped chiffon/linen/knit, skirts/shorts/trousers/jeans, sandals/sneakers/heels, light jacket, hats and bags.",
    wardrobe: [
      g("m-p-top1", "top", ["pink"], 3, { subtype: "blouse", pattern: "floral", fit: "relaxed", ...fab("chiffon") }),
      g("m-p-top2", "top", ["cream"], 3, { subtype: "sweater", pattern: "striped", fit: "relaxed", ...fab("knit") }),
      g("m-p-top3", "top", ["blue"], 2, { subtype: "t-shirt", fit: "regular", ...fab("cotton") }),
      g("m-p-top4", "top", ["white"], 2, { subtype: "tank top", fit: "regular", ...fab("cotton") }),
      g("m-p-bot1", "bottom", ["cream"], 3, { subtype: "skirt", fit: "relaxed", ...fab("linen") }),
      g("m-p-bot2", "bottom", ["blue"], 3, { subtype: "trousers", fit: "wide-leg", ...fab("linen") }),
      g("m-p-bot3", "bottom", ["green"], 2, { subtype: "shorts", fit: "regular", ...fab("cotton") }),
      g("m-p-bot4", "bottom", ["blue"], 2, { subtype: "jeans", fit: "relaxed", ...fab("denim") }),
      g("m-p-shoe1", "shoes", ["tan"], 3, { subtype: "sandals", ...fab("leather") }),
      g("m-p-shoe2", "shoes", ["white"], 2, { subtype: "sneakers", ...fab("canvas") }),
      g("m-p-shoe3", "shoes", ["white"], 4, { subtype: "heels" }),
      g("m-p-coat1", "outerwear", ["cream"], 3, { subtype: "jacket", fit: "relaxed", ...fab("cotton") }),
      g("m-p-acc1", "accessory", ["yellow"], 2, { subtype: "bag", ...fab("leather") }),
      g("m-p-acc2", "accessory", ["tan"], 2, { subtype: "hat", ...fab("cotton") }),
      g("m-p-dress1", "dress", ["pink"], 3, { subtype: "dress", pattern: "floral", fit: "relaxed", ...fab("chiffon") }),
      g("m-p-dress2", "dress", ["blue"], 3, { subtype: "dress", fit: "relaxed", ...fab("linen") }),
    ],
  },
  {
    name: "Mega Active",
    blurb: "Gym/athleisure wardrobe — sweatshirt/tank/tees, leggings/joggers/shorts, running shoes/sneakers/sandals, light jacket, cap/bag, knit layer.",
    wardrobe: [
      g("m-a-top1", "top", ["grey"], 1, { subtype: "sweatshirt", fit: "relaxed", ...fab("cotton") }),
      g("m-a-top2", "top", ["teal"], 1, { subtype: "tank top", fit: "slim", ...fab("cotton") }),
      g("m-a-top3", "top", ["white"], 1, { subtype: "t-shirt", fit: "regular", ...fab("cotton") }),
      g("m-a-top4", "top", ["black"], 2, { subtype: "t-shirt", fit: "slim", ...fab("cotton") }),
      g("m-a-top5", "top", ["grey"], 2, { subtype: "sweater", fit: "relaxed", ...fab("knit") }),
      g("m-a-bot1", "bottom", ["black"], 1, { subtype: "leggings", fit: "skin-tight", ...fab("knit") }),
      g("m-a-bot2", "bottom", ["grey"], 1, { subtype: "joggers", fit: "relaxed", ...fab("cotton") }),
      g("m-a-bot3", "bottom", ["blue"], 1, { subtype: "shorts", fit: "regular", ...fab("cotton") }),
      g("m-a-bot4", "bottom", ["black"], 2, { subtype: "shorts", fit: "regular", ...fab("cotton") }),
      g("m-a-shoe1", "shoes", ["white"], 1, { subtype: "running shoes", ...fab("canvas") }),
      g("m-a-shoe2", "shoes", ["black"], 1, { subtype: "sneakers", ...fab("leather") }),
      g("m-a-shoe3", "shoes", ["tan"], 2, { subtype: "sandals", ...fab("leather") }),
      g("m-a-coat1", "outerwear", ["black"], 2, { subtype: "jacket", fit: "relaxed", ...fab("cotton") }),
      g("m-a-coat2", "outerwear", ["teal"], 2, { subtype: "jacket", fit: "boxy", ...fab("cotton") }),
      g("m-a-acc1", "accessory", ["black"], 1, { subtype: "hat", ...fab("cotton") }),
      g("m-a-acc2", "accessory", ["grey"], 2, { subtype: "bag", ...fab("canvas") }),
    ],
  },
  {
    name: "Mega Coastal",
    blurb: "Beach/pool/travel wardrobe — linen/cotton/chiffon tops/dresses, shorts/skirts/trousers, sandals/sneakers/boots, denim jacket, hat/bag.",
    wardrobe: [
      g("m-c-top1", "top", ["white"], 2, { subtype: "blouse", fit: "relaxed", ...fab("linen") }),
      g("m-c-top2", "top", ["teal"], 1, { subtype: "t-shirt", fit: "regular", ...fab("cotton") }),
      g("m-c-top3", "top", ["cream"], 3, { subtype: "sweater", fit: "relaxed", ...fab("knit") }),
      g("m-c-top4", "top", ["white"], 1, { subtype: "tank top", fit: "regular", ...fab("cotton") }),
      g("m-c-bot1", "bottom", ["cream"], 2, { subtype: "shorts", fit: "regular", ...fab("linen") }),
      g("m-c-bot2", "bottom", ["blue"], 3, { subtype: "trousers", fit: "wide-leg", ...fab("linen") }),
      g("m-c-bot3", "bottom", ["pink"], 2, { subtype: "skirt", fit: "relaxed", ...fab("cotton") }),
      g("m-c-shoe1", "shoes", ["tan"], 2, { subtype: "sandals", ...fab("leather") }),
      g("m-c-shoe2", "shoes", ["white"], 2, { subtype: "sneakers", ...fab("canvas") }),
      g("m-c-shoe3", "shoes", ["brown"], 3, { subtype: "boot", ...fab("leather") }),
      g("m-c-coat1", "outerwear", ["blue"], 2, { subtype: "jacket", fit: "relaxed", ...fab("denim") }),
      g("m-c-acc1", "accessory", ["cream"], 2, { subtype: "hat", ...fab("cotton") }),
      g("m-c-acc2", "accessory", ["tan"], 2, { subtype: "bag", ...fab("canvas") }),
      g("m-c-dress1", "dress", ["white"], 2, { subtype: "dress", fit: "relaxed", ...fab("linen") }),
      g("m-c-dress2", "dress", ["teal"], 3, { subtype: "dress", fit: "relaxed", ...fab("chiffon") }),
    ],
  },
  {
    name: "Mega Evening",
    blurb: "Evening wardrobe — lace/silk/velvet blouses, velvet/silk bottoms, heels/sandals/boots, blazer/leather jackets, dresses, bag.",
    wardrobe: [
      g("m-e-top1", "top", ["black"], 4, { subtype: "blouse", fit: "slim", ...fab("lace") }),
      g("m-e-top2", "top", ["red"], 3, { subtype: "sweater", fit: "skin-tight", ...fab("velvet") }),
      g("m-e-top3", "top", ["purple"], 4, { subtype: "blouse", pattern: "floral", fit: "tailored", ...fab("silk") }),
      g("m-e-top4", "top", ["white"], 3, { subtype: "blouse", fit: "tailored", ...fab("silk") }),
      g("m-e-bot1", "bottom", ["black"], 4, { subtype: "trousers", fit: "tailored", ...fab("velvet") }),
      g("m-e-bot2", "bottom", ["navy"], 4, { subtype: "skirt", fit: "slim", ...fab("silk") }),
      g("m-e-bot3", "bottom", ["black"], 2, { subtype: "jeans", fit: "slim", ...fab("denim") }),
      g("m-e-shoe1", "shoes", ["black"], 4, { subtype: "heels" }),
      g("m-e-shoe2", "shoes", ["tan"], 3, { subtype: "sandals", ...fab("leather") }),
      g("m-e-shoe3", "shoes", ["black"], 4, { subtype: "boot", ...fab("leather") }),
      g("m-e-coat1", "outerwear", ["black"], 4, { subtype: "blazer", fit: "tailored", ...fab("wool") }),
      g("m-e-coat2", "outerwear", ["red"], 3, { subtype: "jacket", fit: "slim", ...fab("leather") }),
      g("m-e-acc1", "accessory", ["black"], 3, { subtype: "bag", ...fab("leather") }),
      g("m-e-dress1", "dress", ["pink"], 3, { subtype: "dress", fit: "relaxed", ...fab("chiffon") }),
      g("m-e-dress2", "dress", ["black"], 4, { subtype: "dress", fit: "tailored", ...fab("velvet") }),
    ],
  },
  {
    name: "Mega Street",
    blurb: "Street/utility wardrobe — graphic/oversized tees, knit, jeans/joggers/shorts, sneakers/boots/sandals, denim/leather jackets, cap/bag/scarf.",
    wardrobe: [
      g("m-s-top1", "top", ["white"], 2, { subtype: "t-shirt", pattern: "graphic", fit: "oversized", ...fab("cotton") }),
      g("m-s-top2", "top", ["grey"], 2, { subtype: "sweater", fit: "relaxed", ...fab("knit") }),
      g("m-s-top3", "top", ["black"], 2, { subtype: "t-shirt", fit: "slim", ...fab("cotton") }),
      g("m-s-top4", "top", ["cream"], 3, { subtype: "sweater", fit: "relaxed", ...fab("knit") }),
      g("m-s-bot1", "bottom", ["blue"], 2, { subtype: "jeans", fit: "baggy", ...fab("denim") }),
      g("m-s-bot2", "bottom", ["black"], 2, { subtype: "joggers", fit: "relaxed", ...fab("cotton") }),
      g("m-s-bot3", "bottom", ["green"], 2, { subtype: "shorts", fit: "regular", ...fab("cotton") }),
      g("m-s-bot4", "bottom", ["black"], 2, { subtype: "skirt", fit: "relaxed", ...fab("cotton") }),
      g("m-s-shoe1", "shoes", ["white"], 2, { subtype: "sneakers", ...fab("leather") }),
      g("m-s-shoe2", "shoes", ["black"], 3, { subtype: "boot", ...fab("leather") }),
      g("m-s-shoe3", "shoes", ["tan"], 2, { subtype: "sandals", ...fab("leather") }),
      g("m-s-coat1", "outerwear", ["blue"], 2, { subtype: "jacket", fit: "relaxed", ...fab("denim") }),
      g("m-s-coat2", "outerwear", ["black"], 3, { subtype: "jacket", fit: "boxy", ...fab("leather") }),
      g("m-s-acc1", "accessory", ["black"], 2, { subtype: "hat", ...fab("cotton") }),
      g("m-s-acc2", "accessory", ["black"], 2, { subtype: "bag", ...fab("canvas") }),
      g("m-s-acc3", "accessory", ["grey"], 2, { subtype: "scarf", ...fab("knit") }),
    ],
  },
  {
    name: "Mega Winter",
    blurb: "Cold-weather wardrobe — wool/knit/silk layers, wool trousers/skirt, boots/heels/loafers, blazer/wool coats, scarf/belt/bag.",
    wardrobe: [
      g("m-wi-top1", "top", ["white"], 4, { subtype: "blouse", fit: "tailored", ...fab("silk") }),
      g("m-wi-top2", "top", ["cream"], 3, { subtype: "sweater", fit: "relaxed", ...fab("knit") }),
      g("m-wi-top3", "top", ["black"], 3, { subtype: "sweater", fit: "slim", ...fab("knit") }),
      g("m-wi-top4", "top", ["grey"], 3, { subtype: "blouse", fit: "regular", ...fab("wool") }),
      g("m-wi-bot1", "bottom", ["black"], 4, { subtype: "trousers", fit: "tailored", ...fab("wool") }),
      g("m-wi-bot2", "bottom", ["grey"], 3, { subtype: "trousers", fit: "wide-leg", ...fab("wool") }),
      g("m-wi-bot3", "bottom", ["navy"], 4, { subtype: "skirt", fit: "slim", ...fab("wool") }),
      g("m-wi-bot4", "bottom", ["blue"], 2, { subtype: "jeans", fit: "relaxed", ...fab("denim") }),
      g("m-wi-shoe1", "shoes", ["black"], 4, { subtype: "boot", ...fab("leather") }),
      g("m-wi-shoe2", "shoes", ["black"], 4, { subtype: "heels" }),
      g("m-wi-shoe3", "shoes", ["brown"], 3, { subtype: "loafers", ...fab("leather") }),
      g("m-wi-coat1", "outerwear", ["navy"], 4, { subtype: "blazer", fit: "tailored", ...fab("wool") }),
      g("m-wi-coat2", "outerwear", ["grey"], 3, { subtype: "coat", fit: "tailored", ...fab("wool") }),
      g("m-wi-coat3", "outerwear", ["black"], 4, { subtype: "coat", fit: "tailored", ...fab("wool") }),
      g("m-wi-acc1", "accessory", ["grey"], 2, { subtype: "scarf", ...fab("knit") }),
      g("m-wi-acc2", "accessory", ["black"], 3, { subtype: "bag", ...fab("leather") }),
      g("m-wi-acc3", "accessory", ["brown"], 3, { subtype: "belt", ...fab("leather") }),
    ],
  },
  {
    name: "Mega Boho",
    blurb: "Boho wardrobe — floral silk/chiffon blouses, knit, jeans/shorts/skirt, boots/sandals/sneakers, leather jacket, hat/scarf/bag, dress.",
    wardrobe: [
      g("m-b-top1", "top", ["purple"], 3, { subtype: "blouse", pattern: "floral", fit: "relaxed", ...fab("silk") }),
      g("m-b-top2", "top", ["pink"], 2, { subtype: "blouse", pattern: "floral", fit: "relaxed", ...fab("chiffon") }),
      g("m-b-top3", "top", ["cream"], 2, { subtype: "sweater", fit: "relaxed", ...fab("knit") }),
      g("m-b-top4", "top", ["teal"], 2, { subtype: "t-shirt", fit: "regular", ...fab("cotton") }),
      g("m-b-bot1", "bottom", ["blue"], 2, { subtype: "jeans", fit: "relaxed", ...fab("denim") }),
      g("m-b-bot2", "bottom", ["green"], 2, { subtype: "shorts", fit: "regular", ...fab("cotton") }),
      g("m-b-bot3", "bottom", ["cream"], 3, { subtype: "skirt", fit: "relaxed", ...fab("linen") }),
      g("m-b-shoe1", "shoes", ["brown"], 3, { subtype: "boot", ...fab("leather") }),
      g("m-b-shoe2", "shoes", ["tan"], 2, { subtype: "sandals", ...fab("leather") }),
      g("m-b-shoe3", "shoes", ["white"], 2, { subtype: "sneakers", ...fab("canvas") }),
      g("m-b-coat1", "outerwear", ["brown"], 3, { subtype: "jacket", fit: "boxy", ...fab("leather") }),
      g("m-b-acc1", "accessory", ["brown"], 2, { subtype: "hat", ...fab("cotton") }),
      g("m-b-acc2", "accessory", ["tan"], 2, { subtype: "bag", ...fab("leather") }),
      g("m-b-acc3", "accessory", ["grey"], 2, { subtype: "scarf", ...fab("knit") }),
      g("m-b-dress1", "dress", ["red"], 3, { subtype: "dress", fit: "relaxed", ...fab("chiffon") }),
    ],
  },
];

const CASES: Array<{ occasion: Occasion; tempC: number; rain?: boolean; seed: number }> = [
  { occasion: "office", tempC: 18, seed: 201 },
  { occasion: "work", tempC: 24, seed: 202 },
  { occasion: "work-from-home", tempC: 12, seed: 203 },
  { occasion: "interview", tempC: 16, rain: true, seed: 204 },
  { occasion: "presentation", tempC: 16, rain: true, seed: 205 },
  { occasion: "client-meeting", tempC: 18, seed: 206 },
  { occasion: "casual-friday", tempC: 18, rain: true, seed: 207 },
  { occasion: "funeral", tempC: 12, seed: 208 },
  { occasion: "date", tempC: 24, seed: 209 },
  { occasion: "coffee", tempC: 8, seed: 210 },
  { occasion: "brunch", tempC: 22, seed: 211 },
  { occasion: "date-night", tempC: 14, rain: true, seed: 212 },
  { occasion: "party", tempC: 30, seed: 213 },
  { occasion: "night-out", tempC: 10, rain: true, seed: 214 },
  { occasion: "club", tempC: 26, seed: 215 },
  { occasion: "wedding", tempC: 28, seed: 216 },
  { occasion: "concert", tempC: 19, rain: true, seed: 217 },
  { occasion: "festival", tempC: 16, rain: true, seed: 218 },
  { occasion: "photoshoot", tempC: 21, seed: 219 },
  { occasion: "beach", tempC: 26, seed: 220 },
  { occasion: "pool", tempC: 18, seed: 221 },
  { occasion: "errands", tempC: 18, rain: true, seed: 222 },
  { occasion: "travel", tempC: 26, seed: 223 },
  { occasion: "airport", tempC: 8, seed: 224 },
  { occasion: "gym", tempC: 30, seed: 225 },
  { occasion: "yoga", tempC: 21, seed: 226 },
  { occasion: "run", tempC: 8, rain: true, seed: 227 },
  { occasion: "hiking", tempC: 12, rain: true, seed: 228 },
  { occasion: "casual", tempC: 23, seed: 229 },
  { occasion: "day-out", tempC: 22, seed: 230 },
  { occasion: "stay-home", tempC: 10, seed: 231 },
  { occasion: "sick-day", tempC: 20, seed: 232 },
  { occasion: "rainy-day", tempC: 10, rain: true, seed: 233 },
];

const SPARSE: Array<{ name: string; occasion: Occasion; tempC: number; rain?: boolean; wardrobe: Garment[] }> = [
  {
    name: "funeral bright sandals",
    occasion: "funeral",
    tempC: 12,
    wardrobe: [g("m-sp-fn-t", "top", ["pink"], 3, { subtype: "blouse", pattern: "floral", ...fab("chiffon") }), g("m-sp-fn-b", "bottom", ["green"], 3, { subtype: "skirt", ...fab("silk") }), g("m-sp-fn-s", "shoes", ["tan"], 2, { subtype: "sandals" })],
  },
  {
    name: "wedding 28 boots",
    occasion: "wedding",
    tempC: 28,
    wardrobe: [g("m-sp-wd-t", "top", ["white"], 3, { subtype: "blouse", ...fab("silk") }), g("m-sp-wd-b", "bottom", ["navy"], 4, { subtype: "skirt", fit: "slim", ...fab("silk") }), g("m-sp-wd-s", "shoes", ["black"], 4, { subtype: "boot", ...fab("leather") })],
  },
  {
    name: "stay-home evening velvet",
    occasion: "stay-home",
    tempC: 21,
    wardrobe: [g("m-sp-sh-t", "top", ["red"], 3, { subtype: "sweater", fit: "skin-tight", ...fab("velvet") }), g("m-sp-sh-b", "bottom", ["black"], 4, { subtype: "trousers", fit: "tailored", ...fab("velvet") }), g("m-sp-sh-s", "shoes", ["black"], 4, { subtype: "heels" })],
  },
  {
    name: "gym sandals",
    occasion: "gym",
    tempC: 22,
    wardrobe: [g("m-sp-gm-t", "top", ["teal"], 1, { subtype: "tank top" }), g("m-sp-gm-b", "bottom", ["black"], 1, { subtype: "leggings" }), g("m-sp-gm-s", "shoes", ["tan"], 2, { subtype: "sandals" })],
  },
  {
    name: "office hot rain sandals",
    occasion: "office",
    tempC: 26,
    rain: true,
    wardrobe: [g("m-sp-of-t", "top", ["white"], 4, { subtype: "blouse" }), g("m-sp-of-b", "bottom", ["black"], 4, { subtype: "trousers" }), g("m-sp-of-s", "shoes", ["tan"], 2, { subtype: "sandals", ...fab("leather") })],
  },
  {
    name: "airport 16 rain shorts",
    occasion: "airport",
    tempC: 16,
    rain: true,
    wardrobe: [g("m-sp-ap-t", "top", ["pink"], 2, { subtype: "t-shirt" }), g("m-sp-ap-b", "bottom", ["cream"], 2, { subtype: "shorts" }), g("m-sp-ap-s", "shoes", ["white"], 2, { subtype: "sneakers", ...fab("canvas") })],
  },
  {
    name: "pool 28 formal coat",
    occasion: "pool",
    tempC: 28,
    wardrobe: [g("m-sp-pl-t", "top", ["cream"], 3, { subtype: "sweater", ...fab("knit") }), g("m-sp-pl-b", "bottom", ["black"], 3, { subtype: "trousers", ...fab("wool") }), g("m-sp-pl-s", "shoes", ["black"], 4, { subtype: "boot", ...fab("leather") })],
  },
  {
    name: "beach 30 boots",
    occasion: "beach",
    tempC: 30,
    wardrobe: [g("m-sp-bc-t", "top", ["white"], 1, { subtype: "tank top" }), g("m-sp-bc-b", "bottom", ["cream"], 2, { subtype: "shorts" }), g("m-sp-bc-s", "shoes", ["brown"], 3, { subtype: "boot", ...fab("leather") })],
  },
  {
    name: "party 30 pink+green",
    occasion: "party",
    tempC: 30,
    wardrobe: [g("m-sp-pt-t", "top", ["pink"], 3, { subtype: "blouse" }), g("m-sp-pt-b", "bottom", ["green"], 2, { subtype: "shorts" }), g("m-sp-pt-s", "shoes", ["white"], 2, { subtype: "sneakers", ...fab("canvas") })],
  },
  {
    name: "yoga leather+scarf",
    occasion: "yoga",
    tempC: 21,
    wardrobe: [g("m-sp-yg-t", "top", ["white"], 2, { subtype: "t-shirt" }), g("m-sp-yg-b", "bottom", ["black"], 1, { subtype: "leggings" }), g("m-sp-yg-s", "shoes", ["black"], 1, { subtype: "sneakers", ...fab("leather") }), g("m-sp-yg-a", "accessory", ["grey"], 2, { subtype: "scarf", ...fab("knit") })],
  },
];

const SWATCH: Record<string, string> = {
  black: "⬛", white: "⬜", cream: "🟨", grey: "🩶", navy: "🟦", tan: "🟫",
  brown: "🟫", red: "🟥", orange: "🟧", yellow: "🟨", green: "🟩", teal: "🟩",
  blue: "🟦", purple: "🟪", pink: "🩷", rust: "🟧",
};

function swatches(colors: string[]): string {
  return colors.map((c) => `${SWATCH[c] ?? "▪️"} ${c}`).join(" + ");
}

function piece(g: Garment): string {
  const a = g.attrs;
  const fabric = a.fabric?.class ? ` [${a.fabric.class}]` : "";
  const subtype = a.subtype ? ` (${a.subtype})` : "";
  const pat = a.pattern && a.pattern !== "solid" ? ` ${a.pattern}` : "";
  const fit = a.fit && a.fit !== "regular" ? ` ${a.fit}` : "";
  return `${swatches(a.colors)} ${a.slot}·f${a.formality}${subtype}${fabric}${pat}${fit}`;
}

function main() {
  const lines: string[] = [];
  lines.push("# StyleMe — automated-oracle pack · mega");
  lines.push("");
  lines.push("**How to use:** skim each row. Reply with the row numbers you would **not** wear (thumbs-down) + borderlines.");
  lines.push("Every outfit is real `recommend()` output (top 2 per context, deduped) from 8 MEGA archetypes × all 33 occasion keys (cold/cool/mild/warm/hot × rain/dry) + 10 sparse 3-piece probes — no hand-picking. Pieces show subtype, fabric class, pattern, and fit where non-default.");
  lines.push("Rows marked `· least-bad` had no clean option in the wardrobe — rank them on **coherence**, not occasion fit (F-B2 rubric).");
  lines.push("");
  let n = 0;
  const seen = new Set<string>();
  for (const arch of ARCHETYPES) {
    lines.push(`## ${arch.name}`);
    lines.push(`_${arch.blurb}_`);
    lines.push("");
    lines.push("| # | Context | Pieces (swatch · slot · formality · subtype · fabric · pattern · fit) |");
    lines.push("|---|---|---|");
    const byId = new Map(arch.wardrobe.map((x) => [x.id, x]));
    for (const c of CASES) {
      const res = recommend({
        userId: `oracle-mega-${arch.name}`,
        wardrobe: arch.wardrobe,
        context: {
          occasion: c.occasion,
          mood: "none",
          weather: { tempC: c.tempC, isRaining: !!c.rain },
          now: Date.UTC(2027, 8, 10 + c.seed),
        },
        prefs: emptyPreference(),
        topK: 2,
      });
      for (const o of res.outfits) {
        const key = `${arch.name}:${[...o.garmentIds].sort().join("+")}`;
        if (seen.has(key)) continue;
        seen.add(key);
        n++;
        const pieces = o.garmentIds.map((id) => piece(byId.get(id)!)).join("; ");
        const rain = c.rain ? " · rain" : "";
        const ctx = res.meta.leastBadFallback
          ? `${c.occasion} ${c.tempC}°${rain} · least-bad`
          : `${c.occasion} ${c.tempC}°${rain}`;
        lines.push(`| ${n} | ${ctx} | ${pieces} |`);
      }
    }
    lines.push("");
  }

  lines.push("## Sparse 3-piece probes");
  lines.push("");
  lines.push("_Minimal wardrobes covering the silent-empty regression class — least-bad ranked where no clean option exists._");
  lines.push("");
  lines.push("| # | Context | Pieces (swatch · slot · formality · subtype · fabric · pattern · fit) |");
  lines.push("|---|---|---|");
  for (const sp of SPARSE) {
    const byId = new Map(sp.wardrobe.map((x) => [x.id, x]));
    const res = recommend({
      userId: `oracle-mega-sparse-${sp.name.replace(/\s+/g, "-")}`,
      wardrobe: sp.wardrobe,
      context: {
        occasion: sp.occasion,
        mood: "none",
        weather: { tempC: sp.tempC, isRaining: !!sp.rain },
        now: Date.UTC(2027, 8, 11),
      },
      prefs: emptyPreference(),
      topK: 1,
    });
    for (const o of res.outfits) {
      n++;
      const pieces = o.garmentIds.map((id) => piece(byId.get(id)!)).join("; ");
      const rain = sp.rain ? " · rain" : "";
      const spCtx = res.meta.leastBadFallback
        ? `${sp.occasion} ${sp.tempC}°${rain} · least-bad`
        : `${sp.occasion} ${sp.tempC}°${rain}`;
      lines.push(`| ${n} | ${spCtx} | ${pieces} |`);
    }
  }
  lines.push("");
  lines.push(`**Total outfits:** ${n} across 8 MEGA archetypes × 33 occasion keys + ${SPARSE.length} sparse probes.`);
  lines.push("");
  lines.push("_Generated from `recommend()` on current main — do not hand-edit._");

  mkdirSync("docs/ORACLE_PACKS", { recursive: true });
  writeFileSync(OUT, lines.join("\n"));
  console.log(`wrote ${OUT} — ${n} outfits`);
}

main();
