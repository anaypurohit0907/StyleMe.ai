/**
 * batch-06 — automated-oracle fresh pack (pre-launch quality gate, Anay order).
 *
 * Fresh archetypes + fresh occasion×temp×RAIN contexts + new dimensions
 * (pattern, fit, season, formality extremes) exercising the shipped stack:
 * Nightowl default, T-162 subtype v2, T-107/T-188 fabric weighting, T-265 ΔE
 * contrast, T-229 wave rules (heat/cold fabrics, gym, clash gate, navy+black,
 * indoor hats), T-246 sneaker gate, T-167 sandal cold fix.
 *
 * Judge-facing output omits engine score + reasons (blind judging); fallback
 * rows are marked `· least-bad` (F-B2 rubric).
 *
 *   npx vite-node ml/scripts/oracle_batch06.ts
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { emptyPreference } from "@styleme/schema";
import type { Garment, GarmentAttrs, Occasion, Slot } from "@styleme/schema";
import { recommend } from "../../packages/engine/src";

const OUT = process.env.ORACLE_OUT ?? "docs/ORACLE_PACKS/batch-06.md";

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

const CASES: Array<{ occasion: Occasion; tempC: number; rain?: boolean; seed: number }> = [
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

const SPARSE: Array<{ name: string; occasion: Occasion; tempC: number; rain?: boolean; wardrobe: Garment[] }> = [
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

function main() {
  const lines: string[] = [];
  lines.push("# StyleMe — automated-oracle pack · batch 06");
  lines.push("");
  lines.push("**How to use:** skim each row. Reply with the row numbers you would **not** wear (thumbs-down) + borderlines.");
  lines.push("Every outfit is real `recommend()` output (top 3 per context, deduped) from 4 NEW wardrobes + 10 NEW contexts (rain, interview, funeral, wedding, date-night, travel, festival, stay-home, brunch, work) + sparse 3-piece probes — no hand-picking. Pieces show subtype, fabric class, pattern, and fit where non-default.");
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
        userId: `oracle-b6-${arch.name}`,
        wardrobe: arch.wardrobe,
        context: {
          occasion: c.occasion,
          mood: "none",
          weather: { tempC: c.tempC, isRaining: !!c.rain },
          now: Date.UTC(2027, 2, 10 + c.seed),
        },
        prefs: emptyPreference(),
        topK: 3,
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
      userId: `oracle-b6-sparse-${sp.name.replace(/\s+/g, "-")}`,
      wardrobe: sp.wardrobe,
      context: {
        occasion: sp.occasion,
        mood: "none",
        weather: { tempC: sp.tempC, isRaining: !!sp.rain },
        now: Date.UTC(2027, 2, 11),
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
  lines.push(`**Total outfits:** ${n} across 4 fresh wardrobes + ${SPARSE.length} sparse probes.`);
  lines.push("");
  lines.push("_Generated from `recommend()` on current main — do not hand-edit._");

  mkdirSync("docs/ORACLE_PACKS", { recursive: true });
  writeFileSync(OUT, lines.join("\n"));
  console.log(`wrote ${OUT} — ${n} outfits`);
}

main();
