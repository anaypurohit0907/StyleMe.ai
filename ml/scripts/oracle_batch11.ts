/**
 * batch-11 — automated-oracle fresh-exploration pack (Anay rotation: 2 fresh + 1 regression).
 *
 * Fresh archetypes + NEW occasion×temp×rain contexts (pool-cool, beach-rain, gym-hot, festival-rain, funeral-hot, stay-home-cold, rainy-day-warm, travel-hot, club-hot, presentation-rain) + new dimensions
 * (pattern, fit, season, formality extremes) exercising the shipped stack:
 * Nightowl default, T-162 subtype v2, T-107/T-188 fabric weighting, T-265 ΔE
 * contrast, T-229 wave rules (heat/cold fabrics, gym, clash gate, navy+black,
 * indoor hats), T-246 sneaker gate, T-167 sandal cold fix.
 *
 * Judge-facing output omits engine score + reasons (blind judging); fallback
 * rows are marked `· least-bad` (F-B2 rubric).
 *
 *   npx vite-node ml/scripts/oracle_batch11.ts
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { emptyPreference } from "@styleme/schema";
import type { Garment, GarmentAttrs, Occasion, Slot } from "@styleme/schema";
import { recommend } from "../../packages/engine/src";

const OUT = "docs/ORACLE_PACKS/batch-11.md";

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
    name: "City Minimal",
    blurb: "Neutral minimal capsule — tees/blouses/knit, tailored trousers/jeans/skirt, sneakers/loafers/boots, blazer + wool coat, belt/bag/scarf for travel, club, presentation, funeral.",
    wardrobe: [
      g("b11-m-top1", "top", ["white"], 2, { subtype: "t-shirt", fit: "regular", ...fab("cotton") }),
      g("b11-m-top2", "top", ["black"], 3, { subtype: "sweater", fit: "slim", ...fab("knit") }),
      g("b11-m-top3", "top", ["grey"], 3, { subtype: "blouse", fit: "tailored", ...fab("cotton") }),
      g("b11-m-top4", "top", ["white"], 4, { subtype: "blouse", fit: "tailored", ...fab("silk") }),
      g("b11-m-bot1", "bottom", ["black"], 4, { subtype: "trousers", fit: "tailored", ...fab("wool") }),
      g("b11-m-bot2", "bottom", ["blue"], 2, { subtype: "jeans", fit: "relaxed", ...fab("denim") }),
      g("b11-m-bot3", "bottom", ["black"], 3, { subtype: "skirt", fit: "slim", ...fab("wool") }),
      g("b11-m-shoe1", "shoes", ["white"], 2, { subtype: "sneakers", ...fab("leather") }),
      g("b11-m-shoe2", "shoes", ["black"], 3, { subtype: "loafers", ...fab("leather") }),
      g("b11-m-shoe3", "shoes", ["black"], 4, { subtype: "boot", ...fab("leather") }),
      g("b11-m-coat1", "outerwear", ["black"], 4, { subtype: "blazer", fit: "tailored", ...fab("wool") }),
      g("b11-m-coat2", "outerwear", ["tan"], 3, { subtype: "coat", fit: "tailored", ...fab("wool") }),
      g("b11-m-acc1", "accessory", ["black"], 3, { subtype: "bag", ...fab("leather") }),
      g("b11-m-acc2", "accessory", ["grey"], 2, { subtype: "scarf", ...fab("knit") }),
    ],
  },
  {
    name: "Tropical Heat",
    blurb: "Hot-weather wardrobe — cotton/linen/chiffon tops, dresses, shorts/skirt, sandals/sneakers, sun hat and light jacket for pool, beach-rain, travel-hot, festival-rain.",
    wardrobe: [
      g("b11-t-top1", "top", ["white"], 1, { subtype: "tank top", fit: "regular", ...fab("cotton") }),
      g("b11-t-top2", "top", ["teal"], 1, { subtype: "t-shirt", fit: "regular", ...fab("cotton") }),
      g("b11-t-top3", "top", ["pink"], 2, { subtype: "blouse", pattern: "floral", fit: "relaxed", ...fab("linen") }),
      g("b11-t-bot1", "bottom", ["cream"], 2, { subtype: "shorts", fit: "regular", ...fab("linen") }),
      g("b11-t-bot2", "bottom", ["green"], 2, { subtype: "shorts", fit: "regular", ...fab("cotton") }),
      g("b11-t-bot3", "bottom", ["blue"], 2, { subtype: "skirt", fit: "relaxed", ...fab("linen") }),
      g("b11-t-shoe1", "shoes", ["tan"], 2, { subtype: "sandals", ...fab("leather") }),
      g("b11-t-shoe2", "shoes", ["white"], 2, { subtype: "sneakers", ...fab("canvas") }),
      g("b11-t-coat1", "outerwear", ["blue"], 2, { subtype: "jacket", fit: "relaxed", ...fab("cotton") }),
      g("b11-t-acc1", "accessory", ["tan"], 1, { subtype: "hat", ...fab("cotton") }),
      g("b11-t-acc2", "accessory", ["yellow"], 2, { subtype: "bag", ...fab("canvas") }),
      g("b11-t-dress1", "dress", ["white"], 2, { subtype: "dress", fit: "relaxed", ...fab("linen") }),
      g("b11-t-dress2", "dress", ["yellow"], 2, { subtype: "dress", fit: "relaxed", ...fab("chiffon") }),
    ],
  },
  {
    name: "Festival Boho",
    blurb: "Colourful boho layers — floral silk blouse, knit, leather jacket, denim/jeans/shorts/skirt, boots/sandals/sneakers, hat, scarf, bag, chiffon dress for festival-rain, travel-hot, club-hot.",
    wardrobe: [
      g("b11-f-top1", "top", ["purple"], 3, { subtype: "blouse", pattern: "floral", fit: "relaxed", ...fab("silk") }),
      g("b11-f-top2", "top", ["cream"], 2, { subtype: "sweater", fit: "relaxed", ...fab("knit") }),
      g("b11-f-top3", "top", ["teal"], 2, { subtype: "t-shirt", fit: "regular", ...fab("cotton") }),
      g("b11-f-bot1", "bottom", ["green"], 2, { subtype: "skirt", fit: "relaxed", ...fab("cotton") }),
      g("b11-f-bot2", "bottom", ["blue"], 2, { subtype: "jeans", fit: "relaxed", ...fab("denim") }),
      g("b11-f-bot3", "bottom", ["cream"], 2, { subtype: "shorts", fit: "regular", ...fab("cotton") }),
      g("b11-f-shoe1", "shoes", ["brown"], 3, { subtype: "boot", ...fab("leather") }),
      g("b11-f-shoe2", "shoes", ["tan"], 2, { subtype: "sandals", ...fab("leather") }),
      g("b11-f-shoe3", "shoes", ["black"], 2, { subtype: "sneakers", ...fab("canvas") }),
      g("b11-f-coat1", "outerwear", ["brown"], 3, { subtype: "jacket", fit: "boxy", ...fab("leather") }),
      g("b11-f-acc1", "accessory", ["brown"], 2, { subtype: "hat", ...fab("cotton") }),
      g("b11-f-acc2", "accessory", ["tan"], 2, { subtype: "bag", ...fab("leather") }),
      g("b11-f-acc3", "accessory", ["grey"], 2, { subtype: "scarf", ...fab("knit") }),
      g("b11-f-dress1", "dress", ["red"], 3, { subtype: "dress", fit: "relaxed", ...fab("chiffon") }),
    ],
  },
  {
    name: "Cozy Home + Gym",
    blurb: "Loungewear + gym wardrobe — sweatshirt/tank/tees, leggings/joggers/shorts, running shoes/sneakers, knit sweater, jeans, light jacket, cap and bag for gym-hot, stay-home-cold, pool-cool, rainy-day-warm.",
    wardrobe: [
      g("b11-c-top1", "top", ["grey"], 1, { subtype: "sweatshirt", fit: "relaxed", ...fab("cotton") }),
      g("b11-c-top2", "top", ["teal"], 1, { subtype: "tank top", fit: "slim", ...fab("cotton") }),
      g("b11-c-top3", "top", ["white"], 1, { subtype: "t-shirt", fit: "regular", ...fab("cotton") }),
      g("b11-c-top4", "top", ["grey"], 2, { subtype: "sweater", fit: "relaxed", ...fab("knit") }),
      g("b11-c-top5", "top", ["cream"], 2, { subtype: "t-shirt", fit: "regular", ...fab("cotton") }),
      g("b11-c-bot1", "bottom", ["black"], 1, { subtype: "leggings", fit: "skin-tight", ...fab("knit") }),
      g("b11-c-bot2", "bottom", ["grey"], 1, { subtype: "joggers", fit: "relaxed", ...fab("cotton") }),
      g("b11-c-bot3", "bottom", ["blue"], 1, { subtype: "shorts", fit: "regular", ...fab("cotton") }),
      g("b11-c-bot4", "bottom", ["blue"], 2, { subtype: "jeans", fit: "relaxed", ...fab("denim") }),
      g("b11-c-shoe1", "shoes", ["white"], 1, { subtype: "running shoes", ...fab("canvas") }),
      g("b11-c-shoe2", "shoes", ["black"], 1, { subtype: "sneakers", ...fab("leather") }),
      g("b11-c-coat1", "outerwear", ["black"], 2, { subtype: "jacket", fit: "relaxed", ...fab("cotton") }),
      g("b11-c-acc1", "accessory", ["black"], 1, { subtype: "hat", ...fab("cotton") }),
      g("b11-c-acc2", "accessory", ["grey"], 2, { subtype: "bag", ...fab("canvas") }),
    ],
  },
];

const CASES: Array<{ occasion: Occasion; tempC: number; rain?: boolean; seed: number }> = [
  { occasion: "pool", tempC: 18, seed: 111 },
  { occasion: "beach", tempC: 20, rain: true, seed: 112 },
  { occasion: "gym", tempC: 30, seed: 113 },
  { occasion: "festival", tempC: 16, rain: true, seed: 114 },
  { occasion: "funeral", tempC: 26, seed: 115 },
  { occasion: "stay-home", tempC: 10, seed: 116 },
  { occasion: "rainy-day", tempC: 24, rain: true, seed: 117 },
  { occasion: "travel", tempC: 26, seed: 118 },
  { occasion: "club", tempC: 26, seed: 119 },
  { occasion: "presentation", tempC: 16, rain: true, seed: 120 },
];

const SPARSE: Array<{ name: string; occasion: Occasion; tempC: number; rain?: boolean; wardrobe: Garment[] }> = [
  {
    name: "pool cool formal",
    occasion: "pool",
    tempC: 18,
    wardrobe: [g("b11-sp-pl-t", "top", ["cream"], 3, { subtype: "sweater", ...fab("knit") }), g("b11-sp-pl-b", "bottom", ["black"], 3, { subtype: "trousers", ...fab("wool") }), g("b11-sp-pl-s", "shoes", ["black"], 4, { subtype: "boot", ...fab("leather") })],
  },
  {
    name: "beach rain sandals",
    occasion: "beach",
    tempC: 20,
    rain: true,
    wardrobe: [g("b11-sp-bc-t", "top", ["teal"], 1, { subtype: "t-shirt" }), g("b11-sp-bc-b", "bottom", ["cream"], 2, { subtype: "shorts" }), g("b11-sp-bc-s", "shoes", ["tan"], 2, { subtype: "sandals" })],
  },
  {
    name: "gym hot sandals",
    occasion: "gym",
    tempC: 30,
    wardrobe: [g("b11-sp-gm-t", "top", ["teal"], 1, { subtype: "tank top" }), g("b11-sp-gm-b", "bottom", ["black"], 1, { subtype: "leggings" }), g("b11-sp-gm-s", "shoes", ["tan"], 2, { subtype: "sandals" })],
  },
  {
    name: "funeral hot bright",
    occasion: "funeral",
    tempC: 26,
    wardrobe: [g("b11-sp-fn-t", "top", ["pink"], 3, { subtype: "blouse", pattern: "floral", ...fab("chiffon") }), g("b11-sp-fn-b", "bottom", ["green"], 3, { subtype: "skirt", ...fab("silk") }), g("b11-sp-fn-s", "shoes", ["tan"], 2, { subtype: "sandals" })],
  },
  {
    name: "stay-home cold boots",
    occasion: "stay-home",
    tempC: 10,
    wardrobe: [g("b11-sp-sh-t", "top", ["cream"], 3, { subtype: "sweater", ...fab("knit") }), g("b11-sp-sh-b", "bottom", ["blue"], 2, { subtype: "jeans", ...fab("denim") }), g("b11-sp-sh-s", "shoes", ["black"], 4, { subtype: "boot", ...fab("leather") })],
  },
  {
    name: "rainy-day warm sandals",
    occasion: "rainy-day",
    tempC: 24,
    rain: true,
    wardrobe: [g("b11-sp-rd-t", "top", ["white"], 2, { subtype: "t-shirt" }), g("b11-sp-rd-b", "bottom", ["cream"], 2, { subtype: "shorts" }), g("b11-sp-rd-s", "shoes", ["tan"], 2, { subtype: "sandals" })],
  },
  {
    name: "presentation rain sneakers",
    occasion: "presentation",
    tempC: 16,
    rain: true,
    wardrobe: [g("b11-sp-pr-t", "top", ["white"], 4, { subtype: "blouse" }), g("b11-sp-pr-b", "bottom", ["black"], 4, { subtype: "trousers" }), g("b11-sp-pr-s", "shoes", ["white"], 2, { subtype: "sneakers", ...fab("canvas") })],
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
  lines.push("# StyleMe — automated-oracle pack · batch 11");
  lines.push("");
  lines.push("**How to use:** skim each row. Reply with the row numbers you would **not** wear (thumbs-down) + borderlines.");
  lines.push("Every outfit is real `recommend()` output (top 3 per context, deduped) from 4 NEW wardrobes + 10 NEW contexts (pool-cool, beach-rain, gym-hot, festival-rain, funeral-hot, stay-home-cold, rainy-day-warm, travel-hot, club-hot, presentation-rain) + sparse 3-piece probes — no hand-picking. Pieces show subtype, fabric class, pattern, and fit where non-default.");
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
        userId: `oracle-b11-${arch.name}`,
        wardrobe: arch.wardrobe,
        context: {
          occasion: c.occasion,
          mood: "none",
          weather: { tempC: c.tempC, isRaining: !!c.rain },
          now: Date.UTC(2027, 6, 10 + c.seed),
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
      userId: `oracle-b11-sparse-${sp.name.replace(/\s+/g, "-")}`,
      wardrobe: sp.wardrobe,
      context: {
        occasion: sp.occasion,
        mood: "none",
        weather: { tempC: sp.tempC, isRaining: !!sp.rain },
        now: Date.UTC(2027, 6, 11),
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
