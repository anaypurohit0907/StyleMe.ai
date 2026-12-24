/**
 * T-304 — regression-batch generator (Anay order: "every 3rd pack reuses
 * earlier archetypes/contexts on CURRENT engine").
 *
 * Re-runs the batch-05 (Tailored / Textured / Heatwave / Cold snap × 8
 * contexts + 7 sparse probes) and batch-06 (Monochrome / Denim & Weekend /
 * Rainy City / Evening Edit × 10 contexts incl. rain + 8 sparse probes)
 * wardrobes + contexts on the current engine, blind judge-facing (no scores
 * or reasons; least-bad marked). Also writes a verdict-regression report
 * comparing the old batch-05/batch-06 thumbs-down + borderline rows against
 * this run (cleared / least-bad / still flagged clean).
 *
 *   npx vite-node ml/scripts/oracle_regression.ts
 */
import { writeFileSync, mkdirSync, readFileSync, existsSync } from "node:fs";
import { emptyPreference } from "@styleme/schema";
import type { Garment, GarmentAttrs, Occasion, Slot } from "@styleme/schema";
import { recommend } from "../../packages/engine/src";

const OUT = "docs/ORACLE_PACKS/batch-07-regression.md";
const REPORT = "docs/ORACLE_PACKS/batch-07-regression-report.md";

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
    addedAt: Date.UTC(2027, 1, 1),
    lastWornAt: null,
    corrections: [],
  };
}

const fab = (cls: "leather" | "denim" | "silk" | "wool" | "cotton" | "suede" | "knit" | "lace" | "velvet" | "linen" | "chiffon" | "canvas"): Partial<GarmentAttrs> => ({
  fabric: { class: cls, confidence: 0.9 },
});

const B5_ARCHETYPES: Array<{ name: string; blurb: string; wardrobe: Garment[] }> = [
  {
    name: "Tailored",
    blurb: "Structured workwear on the v2 subtype set — blazer, blouse, trousers, heel, boot, coat.",
    wardrobe: [
      g("b5-t-top1", "top", ["white"], 4, { subtype: "blouse", ...fab("silk") }),
      g("b5-t-top2", "top", ["cream"], 3, { subtype: "sweater", ...fab("wool") }),
      g("b5-t-top3", "top", ["navy"], 3, { subtype: "blouse", ...fab("cotton") }),
      g("b5-t-bot1", "bottom", ["black"], 4, { subtype: "trousers", ...fab("wool") }),
      g("b5-t-bot2", "bottom", ["grey"], 3, { subtype: "trousers", ...fab("cotton") }),
      g("b5-t-bot3", "bottom", ["navy"], 3, { subtype: "skirt", ...fab("wool") }),
      g("b5-t-shoe1", "shoes", ["black"], 4, { subtype: "heels" }),
      g("b5-t-shoe2", "shoes", ["brown"], 4, { subtype: "boot", ...fab("leather") }),
      g("b5-t-shoe3", "shoes", ["black"], 3, { subtype: "sneakers" }),
      g("b5-t-coat1", "outerwear", ["navy"], 4, { subtype: "blazer", ...fab("wool") }),
      g("b5-t-coat2", "outerwear", ["tan"], 3, { subtype: "coat", ...fab("cotton") }),
      g("b5-t-acc1", "accessory", ["brown"], 3, { subtype: "belt", ...fab("leather") }),
      g("b5-t-dress1", "dress", ["black"], 4, { subtype: "dress", ...fab("velvet") }),
    ],
  },
  {
    name: "Textured",
    blurb: "Fabric-forward: leather, suede, denim, knit, velvet, canvas across the slots.",
    wardrobe: [
      g("b5-x-top1", "top", ["black"], 3, { subtype: "sweater", ...fab("knit") }),
      g("b5-x-top2", "top", ["cream"], 3, { subtype: "sweater", ...fab("wool") }),
      g("b5-x-top3", "top", ["white"], 2, { subtype: "t-shirt", ...fab("cotton") }),
      g("b5-x-bot1", "bottom", ["blue"], 2, { subtype: "jeans", ...fab("denim") }),
      g("b5-x-bot2", "bottom", ["brown"], 3, { subtype: "skirt", ...fab("suede") }),
      g("b5-x-bot3", "bottom", ["black"], 3, { subtype: "trousers", ...fab("velvet") }),
      g("b5-x-shoe1", "shoes", ["brown"], 3, { subtype: "boot", ...fab("leather") }),
      g("b5-x-shoe2", "shoes", ["white"], 2, { subtype: "sneakers", ...fab("canvas") }),
      g("b5-x-shoe3", "shoes", ["black"], 3, { subtype: "sandal", ...fab("leather") }),
      g("b5-x-coat1", "outerwear", ["black"], 3, { subtype: "jacket", ...fab("leather") }),
      g("b5-x-coat2", "outerwear", ["blue"], 2, { subtype: "jacket", ...fab("denim") }),
      g("b5-x-acc1", "accessory", ["brown"], 3, { subtype: "bag", ...fab("suede") }),
    ],
  },
  {
    name: "Heatwave",
    blurb: "Light fabrics for hot days — linen, chiffon, lace, silk; sandal, shorts, dress, skirt.",
    wardrobe: [
      g("b5-h-top1", "top", ["white"], 2, { subtype: "blouse", ...fab("linen") }),
      g("b5-h-top2", "top", ["cream"], 2, { subtype: "t-shirt", ...fab("cotton") }),
      g("b5-h-top3", "top", ["teal"], 2, { subtype: "blouse", ...fab("chiffon") }),
      g("b5-h-bot1", "bottom", ["cream"], 2, { subtype: "shorts", ...fab("linen") }),
      g("b5-h-bot2", "bottom", ["white"], 2, { subtype: "skirt", ...fab("lace") }),
      g("b5-h-bot3", "bottom", ["blue"], 2, { subtype: "shorts", ...fab("cotton") }),
      g("b5-h-shoe1", "shoes", ["tan"], 2, { subtype: "sandals" }),
      g("b5-h-shoe2", "shoes", ["white"], 2, { subtype: "sneakers" }),
      g("b5-h-dress1", "dress", ["cream"], 2, { subtype: "dress", ...fab("linen") }),
      g("b5-h-dress2", "dress", ["pink"], 3, { subtype: "dress", ...fab("silk") }),
      g("b5-h-acc1", "accessory", ["cream"], 2, { subtype: "hat", ...fab("cotton") }),
    ],
  },
  {
    name: "Cold snap",
    blurb: "Heavy layers — wool coat, leather jacket, knit, boot, jeans for the coldest contexts.",
    wardrobe: [
      g("b5-c-top1", "top", ["cream"], 3, { subtype: "sweater", ...fab("knit") }),
      g("b5-c-top2", "top", ["navy"], 3, { subtype: "sweater", ...fab("wool") }),
      g("b5-c-top3", "top", ["black"], 2, { subtype: "t-shirt", ...fab("cotton") }),
      g("b5-c-bot1", "bottom", ["blue"], 3, { subtype: "jeans", ...fab("denim") }),
      g("b5-c-bot2", "bottom", ["black"], 4, { subtype: "trousers", ...fab("wool") }),
      g("b5-c-bot3", "bottom", ["brown"], 3, { subtype: "skirt", ...fab("suede") }),
      g("b5-c-shoe1", "shoes", ["brown"], 4, { subtype: "boot", ...fab("leather") }),
      g("b5-c-shoe2", "shoes", ["black"], 4, { subtype: "boot", ...fab("leather") }),
      g("b5-c-coat1", "outerwear", ["grey"], 4, { subtype: "coat", ...fab("wool") }),
      g("b5-c-coat2", "outerwear", ["brown"], 3, { subtype: "jacket", ...fab("leather") }),
      g("b5-c-acc1", "accessory", ["grey"], 3, { subtype: "scarf", ...fab("knit") }),
      g("b5-c-acc2", "accessory", ["brown"], 3, { subtype: "gloves", ...fab("leather") }),
    ],
  },
];

const B5_CASES: Array<{ occasion: Occasion; tempC: number; seed: number }> = [
  { occasion: "office", tempC: 30, seed: 51 },   // hot office (never used)
  { occasion: "casual", tempC: 10, seed: 52 },   // cool casual
  { occasion: "date", tempC: 26, seed: 53 },     // warm date
  { occasion: "errands", tempC: 20, seed: 54 },  // mild errands
  { occasion: "party", tempC: 32, seed: 55 },    // hot party
  { occasion: "gym", tempC: 30, seed: 56 },      // hot gym
  { occasion: "beach", tempC: 16, seed: 57 },    // cool beach
  { occasion: "office", tempC: 2, seed: 58 },    // freezing office
];

const B5_SPARSE: Array<{ name: string; occasion: Occasion; tempC: number; wardrobe: Garment[] }> = [
  {
    name: "gym f3 shoes",
    occasion: "gym",
    tempC: 30,
    wardrobe: [g("b5-sp-g-t", "top", ["white"], 2), g("b5-sp-g-b", "bottom", ["green"], 2), g("b5-sp-g-s", "shoes", ["red"], 3)],
  },
  {
    name: "beach f3 top",
    occasion: "beach",
    tempC: 24,
    wardrobe: [g("b5-sp-be-t", "top", ["white"], 3), g("b5-sp-be-b", "bottom", ["navy"], 2), g("b5-sp-be-s", "shoes", ["white"], 2)],
  },
  {
    name: "casual pink+green",
    occasion: "casual",
    tempC: 14,
    wardrobe: [g("b5-sp-pg-t", "top", ["pink"], 2), g("b5-sp-pg-b", "bottom", ["green"], 2), g("b5-sp-pg-s", "shoes", ["white"], 2)],
  },
  {
    name: "office all-f2",
    occasion: "office",
    tempC: 20,
    wardrobe: [g("b5-sp-of-t", "top", ["white"], 2), g("b5-sp-of-b", "bottom", ["navy"], 2), g("b5-sp-of-s", "shoes", ["black"], 2)],
  },
  {
    name: "date teal+red",
    occasion: "date",
    tempC: 22,
    wardrobe: [g("b5-sp-tr-t", "top", ["teal"], 3), g("b5-sp-tr-b", "bottom", ["red"], 3), g("b5-sp-tr-s", "shoes", ["black"], 3)],
  },
  {
    name: "party f2 body",
    occasion: "party",
    tempC: 30,
    wardrobe: [g("b5-sp-pa-t", "top", ["white"], 2), g("b5-sp-pa-b", "bottom", ["black"], 2), g("b5-sp-pa-s", "shoes", ["black"], 3)],
  },
  {
    name: "cold no outerwear",
    occasion: "casual",
    tempC: 2,
    wardrobe: [g("b5-sp-cd-t", "top", ["cream"], 3), g("b5-sp-cd-b", "bottom", ["navy"], 3), g("b5-sp-cd-s", "shoes", ["brown"], 3)],
  },
];

const B6_ARCHETYPES: Array<{ name: string; blurb: string; wardrobe: Garment[] }> = [
  {
    name: "Monochrome",
    blurb: "Black / white / grey / cream only — formality, contrast, and ΔE depth on a tight neutral palette.",
    wardrobe: [
      g("b6-m-top1", "top", ["white"], 4, { subtype: "blouse", fit: "tailored", ...fab("silk") }),
      g("b6-m-top2", "top", ["black"], 3, { subtype: "sweater", fit: "relaxed", ...fab("knit") }),
      g("b6-m-top3", "top", ["grey"], 2, { subtype: "t-shirt", fit: "regular", ...fab("cotton") }),
      g("b6-m-bot1", "bottom", ["black"], 4, { subtype: "trousers", fit: "tailored", ...fab("wool") }),
      g("b6-m-bot2", "bottom", ["grey"], 3, { subtype: "trousers", fit: "wide-leg", ...fab("wool") }),
      g("b6-m-bot3", "bottom", ["black"], 3, { subtype: "skirt", fit: "slim", ...fab("wool") }),
      g("b6-m-shoe1", "shoes", ["black"], 4, { subtype: "heels" }),
      g("b6-m-shoe2", "shoes", ["black"], 4, { subtype: "boot", ...fab("leather") }),
      g("b6-m-shoe3", "shoes", ["white"], 2, { subtype: "sneakers", ...fab("canvas") }),
      g("b6-m-coat1", "outerwear", ["black"], 4, { subtype: "blazer", fit: "tailored", ...fab("wool") }),
      g("b6-m-coat2", "outerwear", ["cream"], 3, { subtype: "coat", fit: "relaxed", ...fab("wool") }),
      g("b6-m-acc1", "accessory", ["black"], 3, { subtype: "bag", ...fab("leather") }),
      g("b6-m-dress1", "dress", ["black"], 4, { subtype: "dress", fit: "tailored", ...fab("velvet") }),
    ],
  },
  {
    name: "Denim & Weekend",
    blurb: "Denim on denim + patterns (striped, check, graphic, polka-dot) and relaxed/oversized fits.",
    wardrobe: [
      g("b6-d-top1", "top", ["white"], 2, { subtype: "t-shirt", pattern: "graphic", fit: "oversized", ...fab("cotton") }),
      g("b6-d-top2", "top", ["blue"], 3, { subtype: "blouse", pattern: "striped", fit: "relaxed", ...fab("cotton") }),
      g("b6-d-top3", "top", ["red"], 2, { subtype: "sweater", pattern: "check", fit: "oversized", ...fab("knit") }),
      g("b6-d-bot1", "bottom", ["blue"], 2, { subtype: "jeans", fit: "relaxed", ...fab("denim") }),
      g("b6-d-bot2", "bottom", ["black"], 2, { subtype: "jeans", fit: "baggy", ...fab("denim") }),
      g("b6-d-bot3", "bottom", ["blue"], 2, { subtype: "shorts", fit: "regular", ...fab("denim") }),
      g("b6-d-shoe1", "shoes", ["white"], 2, { subtype: "sneakers", ...fab("canvas") }),
      g("b6-d-shoe2", "shoes", ["brown"], 3, { subtype: "boot", ...fab("leather") }),
      g("b6-d-shoe3", "shoes", ["black"], 2, { subtype: "sandals", ...fab("leather") }),
      g("b6-d-coat1", "outerwear", ["blue"], 2, { subtype: "jacket", fit: "relaxed", ...fab("denim") }),
      g("b6-d-coat2", "outerwear", ["black"], 3, { subtype: "jacket", fit: "boxy", ...fab("leather") }),
      g("b6-d-acc1", "accessory", ["black"], 2, { subtype: "hat", ...fab("cotton") }),
    ],
  },
  {
    name: "Rainy City",
    blurb: "Rain contexts + layered coats/boots/denim/wool — wet-weather coverage and warmth.",
    wardrobe: [
      g("b6-r-top1", "top", ["navy"], 3, { subtype: "sweater", fit: "regular", ...fab("wool") }),
      g("b6-r-top2", "top", ["cream"], 3, { subtype: "sweater", fit: "relaxed", ...fab("knit") }),
      g("b6-r-top3", "top", ["white"], 3, { subtype: "blouse", fit: "tailored", ...fab("cotton") }),
      g("b6-r-bot1", "bottom", ["black"], 3, { subtype: "trousers", fit: "tailored", ...fab("wool") }),
      g("b6-r-bot2", "bottom", ["blue"], 2, { subtype: "jeans", fit: "relaxed", ...fab("denim") }),
      g("b6-r-bot3", "bottom", ["grey"], 3, { subtype: "trousers", fit: "regular", ...fab("wool") }),
      g("b6-r-shoe1", "shoes", ["brown"], 4, { subtype: "boot", ...fab("leather") }),
      g("b6-r-shoe2", "shoes", ["black"], 3, { subtype: "boot", ...fab("leather") }),
      g("b6-r-shoe3", "shoes", ["black"], 2, { subtype: "sneakers", ...fab("canvas") }),
      g("b6-r-coat1", "outerwear", ["navy"], 4, { subtype: "coat", fit: "tailored", ...fab("wool") }),
      g("b6-r-coat2", "outerwear", ["tan"], 3, { subtype: "coat", fit: "relaxed", ...fab("cotton") }),
      g("b6-r-acc1", "accessory", ["black"], 3, { subtype: "bag", ...fab("leather") }),
      g("b6-r-acc2", "accessory", ["grey"], 3, { subtype: "scarf", ...fab("knit") }),
    ],
  },
  {
    name: "Evening Edit",
    blurb: "Jewel tones, silk/velvet/lace, heels/sandals, dresses and blazers for night-out contexts.",
    wardrobe: [
      g("b6-e-top1", "top", ["purple"], 4, { subtype: "blouse", fit: "tailored", pattern: "floral", ...fab("silk") }),
      g("b6-e-top2", "top", ["black"], 4, { subtype: "blouse", fit: "slim", ...fab("lace") }),
      g("b6-e-top3", "top", ["red"], 3, { subtype: "sweater", fit: "skin-tight", ...fab("velvet") }),
      g("b6-e-bot1", "bottom", ["black"], 4, { subtype: "trousers", fit: "tailored", ...fab("velvet") }),
      g("b6-e-bot2", "bottom", ["navy"], 4, { subtype: "skirt", fit: "slim", ...fab("silk") }),
      g("b6-e-shoe1", "shoes", ["black"], 4, { subtype: "heels" }),
      g("b6-e-shoe2", "shoes", ["tan"], 3, { subtype: "sandals", ...fab("leather") }),
      g("b6-e-shoe3", "shoes", ["black"], 4, { subtype: "boot", ...fab("leather") }),
      g("b6-e-coat1", "outerwear", ["black"], 4, { subtype: "blazer", fit: "tailored", ...fab("wool") }),
      g("b6-e-coat2", "outerwear", ["red"], 3, { subtype: "jacket", fit: "slim", ...fab("leather") }),
      g("b6-e-acc1", "accessory", ["black"], 3, { subtype: "bag", ...fab("leather") }),
      g("b6-e-dress1", "dress", ["green"], 4, { subtype: "dress", fit: "slim", pattern: "floral", ...fab("silk") }),
      g("b6-e-dress2", "dress", ["black"], 4, { subtype: "dress", fit: "tailored", ...fab("velvet") }),
      g("b6-e-dress3", "dress", ["pink"], 3, { subtype: "dress", fit: "relaxed", ...fab("chiffon") }),
    ],
  },
];

const B6_CASES: Array<{ occasion: Occasion; tempC: number; rain?: boolean; seed: number }> = [
  { occasion: "interview", tempC: 4, seed: 61 },
  { occasion: "work", tempC: 24, seed: 62 },
  { occasion: "brunch", tempC: 18, rain: true, seed: 63 },
  { occasion: "wedding", tempC: 22, seed: 64 },
  { occasion: "funeral", tempC: 12, seed: 65 },
  { occasion: "rainy-day", tempC: 10, rain: true, seed: 66 },
  { occasion: "date-night", tempC: 20, seed: 67 },
  { occasion: "travel", tempC: 14, rain: true, seed: 68 },
  { occasion: "festival", tempC: 28, seed: 69 },
  { occasion: "stay-home", tempC: 21, seed: 70 },
];

const B6_SPARSE: Array<{ name: string; occasion: Occasion; tempC: number; rain?: boolean; wardrobe: Garment[] }> = [
  {
    name: "interview sneakers",
    occasion: "interview",
    tempC: 20,
    wardrobe: [g("b6-sp-in-t", "top", ["white"], 4, { subtype: "blouse" }), g("b6-sp-in-b", "bottom", ["black"], 4, { subtype: "trousers" }), g("b6-sp-in-s", "shoes", ["white"], 2, { subtype: "sneakers" })],
  },
  {
    name: "rainy-day no coat",
    occasion: "rainy-day",
    tempC: 8,
    rain: true,
    wardrobe: [g("b6-sp-rn-t", "top", ["cream"], 3, { subtype: "sweater" }), g("b6-sp-rn-b", "bottom", ["blue"], 2, { subtype: "jeans" }), g("b6-sp-rn-s", "shoes", ["black"], 2, { subtype: "sneakers" })],
  },
  {
    name: "funeral casual",
    occasion: "funeral",
    tempC: 16,
    wardrobe: [g("b6-sp-fu-t", "top", ["red"], 2, { subtype: "t-shirt" }), g("b6-sp-fu-b", "bottom", ["blue"], 2, { subtype: "shorts" }), g("b6-sp-fu-s", "shoes", ["white"], 2, { subtype: "sneakers" })],
  },
  {
    name: "wedding all-f2",
    occasion: "wedding",
    tempC: 24,
    wardrobe: [g("b6-sp-wd-t", "top", ["white"], 2, { subtype: "t-shirt" }), g("b6-sp-wd-b", "bottom", ["navy"], 2, { subtype: "trousers" }), g("b6-sp-wd-s", "shoes", ["black"], 2, { subtype: "sneakers" })],
  },
  {
    name: "date-night hat",
    occasion: "date-night",
    tempC: 19,
    wardrobe: [g("b6-sp-dn-t", "top", ["black"], 4, { subtype: "blouse" }), g("b6-sp-dn-b", "bottom", ["black"], 4, { subtype: "trousers" }), g("b6-sp-dn-s", "shoes", ["black"], 4, { subtype: "heels" }), g("b6-sp-dn-a", "accessory", ["cream"], 2, { subtype: "hat" })],
  },
  {
    name: "festival sandals cold",
    occasion: "festival",
    tempC: 10,
    wardrobe: [g("b6-sp-fe-t", "top", ["cream"], 3, { subtype: "sweater" }), g("b6-sp-fe-b", "bottom", ["blue"], 2, { subtype: "jeans" }), g("b6-sp-fe-s", "shoes", ["tan"], 2, { subtype: "sandals" })],
  },
  {
    name: "travel pink+green",
    occasion: "travel",
    tempC: 15,
    wardrobe: [g("b6-sp-tr-t", "top", ["pink"], 2, { subtype: "t-shirt" }), g("b6-sp-tr-b", "bottom", ["green"], 2, { subtype: "shorts" }), g("b6-sp-tr-s", "shoes", ["white"], 2, { subtype: "sneakers" })],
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

interface GenRow {
  n: number;
  group: "batch-05" | "batch-06";
  context: string;
  contextBase: string;
  leastBad: boolean;
  descriptor: string;
  pieces: string;
}

function ctxLabel(occasion: Occasion, tempC: number, rain: boolean, leastBad: boolean): { context: string; contextBase: string } {
  const base = `${occasion} ${tempC}°${rain ? " · rain" : ""}`;
  return { contextBase: base, context: leastBad ? `${base} · least-bad` : base };
}

function main() {
  const lines: string[] = [];
  const rows: GenRow[] = [];
  lines.push("# StyleMe — automated-oracle pack · batch 07 (regression)");
  lines.push("");
  lines.push("**How to use:** skim each row. Reply with the row numbers you would **not** wear (thumbs-down) + borderlines.");
  lines.push("**Regression pack:** reuses the batch-05 and batch-06 archetypes + contexts (rain, gym, office, beach, party, stay-home, date-night, wedding, interview, travel, festival, brunch, funeral) on the CURRENT engine — verifies old verdict rows clear/least-bad and fixes did not regress earlier families. Every outfit is real `recommend()` output (top 3 per context, deduped); no hand-picking; engine score/reasons omitted for blind judging.");
  lines.push("Rows marked `· least-bad` had no clean option in the wardrobe — rank them on **coherence**, not occasion fit (F-B2 rubric).");
  lines.push("");
  let n = 0;

  const emit = (
    group: "batch-05" | "batch-06",
    archetypes: Array<{ name: string; blurb: string; wardrobe: Garment[] }>,
    cases: Array<{ occasion: Occasion; tempC: number; rain?: boolean; seed: number }>,
    sparse: Array<{ name: string; occasion: Occasion; tempC: number; rain?: boolean; wardrobe: Garment[] }>,
  ) => {
    const seen = new Set<string>();
    for (const arch of archetypes) {
      lines.push(`## ${group} · ${arch.name}`);
      lines.push(`_${arch.blurb}_`);
      lines.push("");
      lines.push("| # | Context | Pieces (swatch · slot · formality · subtype · fabric · pattern · fit) |");
      lines.push("|---|---|---|");
      const byId = new Map(arch.wardrobe.map((x) => [x.id, x]));
      for (const c of cases) {
        const res = recommend({
          userId: `oracle-reg-${group}-${arch.name}`,
          wardrobe: arch.wardrobe,
          context: {
            occasion: c.occasion,
            mood: "none",
            weather: { tempC: c.tempC, isRaining: !!c.rain },
            now: Date.UTC(2027, group === "batch-05" ? 1 : 2, 10 + c.seed),
          },
          prefs: emptyPreference(),
          topK: 3,
        });
        for (const o of res.outfits) {
          const key = `${group}:${arch.name}:${[...o.garmentIds].sort().join("+")}`;
          if (seen.has(key)) continue;
          seen.add(key);
          n++;
          const pieces = o.garmentIds.map((id) => piece(byId.get(id)!)).join("; ");
          const leastBad = res.meta.leastBadFallback;
          const { context, contextBase } = ctxLabel(c.occasion, c.tempC, !!c.rain, leastBad);
          lines.push(`| ${n} | ${context} | ${pieces} |`);
          rows.push({
            n, group, context, contextBase, leastBad,
            descriptor: o.garmentIds.map((id) => piece(byId.get(id)!)).sort().join("; "),
            pieces,
          });
        }
      }
      lines.push("");
    }
    lines.push(`## ${group} · Sparse 3-piece probes`);
    lines.push("");
    lines.push("_Minimal wardrobes covering the silent-empty regression class — least-bad ranked where no clean option exists._");
    lines.push("");
    lines.push("| # | Context | Pieces (swatch · slot · formality · subtype · fabric · pattern · fit) |");
    lines.push("|---|---|---|");
    for (const sp of sparse) {
      const byId = new Map(sp.wardrobe.map((x) => [x.id, x]));
      const res = recommend({
        userId: `oracle-reg-${group}-sparse-${sp.name.replace(/\s+/g, "-")}`,
        wardrobe: sp.wardrobe,
        context: {
          occasion: sp.occasion,
          mood: "none",
          weather: { tempC: sp.tempC, isRaining: !!sp.rain },
          now: Date.UTC(2027, group === "batch-05" ? 1 : 2, 11),
        },
        prefs: emptyPreference(),
        topK: 1,
      });
      for (const o of res.outfits) {
        n++;
        const pieces = o.garmentIds.map((id) => piece(byId.get(id)!)).join("; ");
        const leastBad = res.meta.leastBadFallback;
        const { context, contextBase } = ctxLabel(sp.occasion, sp.tempC, !!sp.rain, leastBad);
        lines.push(`| ${n} | ${context} | ${pieces} |`);
        rows.push({
          n, group, context, contextBase, leastBad,
          descriptor: o.garmentIds.map((id) => piece(byId.get(id)!)).sort().join("; "),
          pieces,
        });
      }
    }
    lines.push("");
  };

  emit("batch-05", B5_ARCHETYPES, B5_CASES, B5_SPARSE);
  emit("batch-06", B6_ARCHETYPES, B6_CASES, B6_SPARSE);

  lines.push(`**Total outfits:** ${n} (batch-05 regression + batch-06 regression, including sparse probes).`);
  lines.push("");
  lines.push("_Generated from `recommend()` on current main — do not hand-edit._");

  mkdirSync("docs/ORACLE_PACKS", { recursive: true });
  writeFileSync(OUT, lines.join("\n"));
  console.log(`wrote ${OUT} — ${n} outfits`);

  writeReport(rows);
}

// ---------------------------------------------------------------------------
// Verdict-regression report: old batch-05 / batch-06 thumbs-down + borderline
// rows vs this regression run (normalize descriptors the same way oracle_eval
// does; strip the least-bad suffix so least-bad rows are reported distinctly).
// ---------------------------------------------------------------------------

interface RatedRow { n: number; contextBase: string; descriptor: string }

function parseRated(path: string): Map<number, RatedRow> {
  const out = new Map<number, RatedRow>();
  if (!existsSync(path)) return out;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const m = line.match(/^\|\s*(\d+)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|/);
    if (!m) continue;
    const descriptor = m[3]!
      .split(";")
      .map((s) => s.trim().replace(/^[^\s]+\s+/, "").replace(/\s+/g, " "))
      .sort()
      .join("; ");
    const contextBase = m[2]!.trim().replace(/\s*·\s*least-bad\s*$/, "");
    out.set(Number(m[1]), { n: Number(m[1]), contextBase, descriptor });
  }
  return out;
}

function normalizeDescriptor(pieces: string): string {
  return pieces
    .split(";")
    .map((s) => s.trim().replace(/^[^\s]+\s+/, "").replace(/\s+/g, " "))
    .sort()
    .join("; ");
}

function writeReport(rows: GenRow[]) {
  const out: string[] = [];
  out.push("# StyleMe — batch-07 regression report (old verdict rows vs current engine)");
  out.push("");
  out.push("Generated by `ml/scripts/oracle_regression.ts` alongside `batch-07-regression.md`.");
  out.push("Status per old rated row (same context + same pieces): **cleared** (row no longer offered), **least-bad** (same outfit now marked least-bad — honest wardrobe gap), **STILL FLAGGED** (same outfit still offered clean).");
  out.push("");
  const specs: Array<{ label: string; group: GenRow["group"]; verdicts: string; rated: string }> = [
    { label: "batch-05", group: "batch-05", verdicts: "docs/ORACLE_PACKS/verdicts-batch-05.json", rated: "docs/ORACLE_PACKS/batch-05.md" },
    { label: "batch-06", group: "batch-06", verdicts: "docs/ORACLE_PACKS/verdicts-batch-06.json", rated: "docs/ORACLE_PACKS/batch-06.md" },
  ];
  for (const spec of specs) {
    if (!existsSync(spec.verdicts) || !existsSync(spec.rated)) {
      out.push(`## ${spec.label} — skipped (missing ${!existsSync(spec.verdicts) ? spec.verdicts : spec.rated})`);
      out.push("");
      continue;
    }
    const verdicts = JSON.parse(readFileSync(spec.verdicts, "utf8")) as { thumbsDown: number[]; borderline: number[] };
    const rated = parseRated(spec.rated);
    const current = new Map<string, GenRow>();
    for (const r of rows) {
      if (r.group !== spec.group) continue;
      current.set(`${r.contextBase}|${normalizeDescriptor(r.pieces)}`, r);
    }
    out.push(`## ${spec.label}`);
    out.push("");
    const summarize = (label: string, nums: number[]) => {
      let cleared = 0, leastBad = 0, still = 0;
      const detail: string[] = [];
      for (const n of nums) {
        const r = rated.get(n);
        if (!r) { detail.push(`- #${n}: MISSING from rated pack`); continue; }
        const hit = current.get(`${r.contextBase}|${r.descriptor}`);
        let status: string;
        if (!hit) { cleared++; status = "cleared"; }
        else if (hit.leastBad) { leastBad++; status = "least-bad"; }
        else { still++; status = "STILL FLAGGED"; }
        detail.push(`- #${n} ${r.contextBase} — **${status}**: ${r.descriptor}`);
      }
      out.push(`### ${label} — ${nums.length} rated: cleared ${cleared}, least-bad ${leastBad}, still flagged clean ${still}`);
      out.push("");
      out.push(...detail);
      out.push("");
    };
    summarize("Thumbs-down", verdicts.thumbsDown);
    summarize("Borderline", verdicts.borderline);
  }
  writeFileSync(REPORT, out.join("\n"));
  console.log(`wrote ${REPORT}`);
}

main();
