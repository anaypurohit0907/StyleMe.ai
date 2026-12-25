/**
 * batch-12 — automated-oracle fresh-exploration pack (Anay rotation: 2 fresh + 1 regression).
 *
 * Fresh archetypes + NEW occasion×temp×rain contexts (office-cool, errands-hot, airport-cold, beach-hot, coffee-mild, date-rain, wedding-cold, wfh-cold, concert-hot, yoga-hot) + new dimensions
 * (pattern, fit, season, formality extremes) exercising the shipped stack:
 * Nightowl default, T-162 subtype v2, T-107/T-188 fabric weighting, T-265 ΔE
 * contrast, T-229 wave rules (heat/cold fabrics, gym, clash gate, navy+black,
 * indoor hats), T-246 sneaker gate, T-167 sandal cold fix.
 *
 * Judge-facing output omits engine score + reasons (blind judging); fallback
 * rows are marked `· least-bad` (F-B2 rubric).
 *
 *   npx vite-node ml/scripts/oracle_batch12.ts
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { emptyPreference } from "@styleme/schema";
import type { Garment, GarmentAttrs, Occasion, Slot } from "@styleme/schema";
import { recommend } from "../../packages/engine/src";

const OUT = "docs/ORACLE_PACKS/batch-12.md";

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
    name: "Rainy Commuter",
    blurb: "Cool-weather commute capsule — silk/cotton blouses, knit, wool trousers/skirt, boots/loafers/sneakers, wool coat + denim/leather jacket, bag and scarf for office/airport/rain.",
    wardrobe: [
      g("b12-r-top1", "top", ["white"], 4, { subtype: "blouse", fit: "tailored", ...fab("silk") }),
      g("b12-r-top2", "top", ["navy"], 3, { subtype: "blouse", fit: "regular", ...fab("cotton") }),
      g("b12-r-top3", "top", ["cream"], 3, { subtype: "sweater", fit: "relaxed", ...fab("knit") }),
      g("b12-r-top4", "top", ["grey"], 2, { subtype: "t-shirt", fit: "regular", ...fab("cotton") }),
      g("b12-r-bot1", "bottom", ["black"], 4, { subtype: "trousers", fit: "tailored", ...fab("wool") }),
      g("b12-r-bot2", "bottom", ["navy"], 4, { subtype: "skirt", fit: "slim", ...fab("wool") }),
      g("b12-r-bot3", "bottom", ["blue"], 2, { subtype: "jeans", fit: "relaxed", ...fab("denim") }),
      g("b12-r-shoe1", "shoes", ["black"], 4, { subtype: "boot", ...fab("leather") }),
      g("b12-r-shoe2", "shoes", ["black"], 3, { subtype: "loafers", ...fab("leather") }),
      g("b12-r-shoe3", "shoes", ["white"], 2, { subtype: "sneakers", ...fab("canvas") }),
      g("b12-r-coat1", "outerwear", ["tan"], 3, { subtype: "coat", fit: "tailored", ...fab("wool") }),
      g("b12-r-coat2", "outerwear", ["blue"], 2, { subtype: "jacket", fit: "relaxed", ...fab("denim") }),
      g("b12-r-acc1", "accessory", ["grey"], 2, { subtype: "scarf", ...fab("knit") }),
      g("b12-r-acc2", "accessory", ["black"], 3, { subtype: "bag", ...fab("leather") }),
    ],
  },
  {
    name: "Summer Sport",
    blurb: "Hot-day active wardrobe — tank/t-shirt, leggings/shorts/joggers, running shoes/sneakers/sandals, light jacket, cap, bag for yoga-hot/beach-hot/errands-hot/hiking-mild.",
    wardrobe: [
      g("b12-s-top1", "top", ["teal"], 1, { subtype: "tank top", fit: "slim", ...fab("cotton") }),
      g("b12-s-top2", "top", ["white"], 1, { subtype: "t-shirt", fit: "regular", ...fab("cotton") }),
      g("b12-s-top3", "top", ["grey"], 1, { subtype: "sweatshirt", fit: "relaxed", ...fab("cotton") }),
      g("b12-s-top4", "top", ["cream"], 2, { subtype: "sweater", fit: "relaxed", ...fab("knit") }),
      g("b12-s-bot1", "bottom", ["black"], 1, { subtype: "leggings", fit: "skin-tight", ...fab("knit") }),
      g("b12-s-bot2", "bottom", ["grey"], 1, { subtype: "joggers", fit: "relaxed", ...fab("cotton") }),
      g("b12-s-bot3", "bottom", ["blue"], 1, { subtype: "shorts", fit: "regular", ...fab("cotton") }),
      g("b12-s-bot4", "bottom", ["cream"], 2, { subtype: "shorts", fit: "regular", ...fab("linen") }),
      g("b12-s-shoe1", "shoes", ["white"], 1, { subtype: "running shoes", ...fab("canvas") }),
      g("b12-s-shoe2", "shoes", ["black"], 1, { subtype: "sneakers", ...fab("leather") }),
      g("b12-s-shoe3", "shoes", ["tan"], 2, { subtype: "sandals", ...fab("leather") }),
      g("b12-s-coat1", "outerwear", ["blue"], 2, { subtype: "jacket", fit: "relaxed", ...fab("cotton") }),
      g("b12-s-acc1", "accessory", ["black"], 1, { subtype: "hat", ...fab("cotton") }),
      g("b12-s-acc2", "accessory", ["tan"], 2, { subtype: "bag", ...fab("canvas") }),
    ],
  },
  {
    name: "Tailored Edge",
    blurb: "Sharp minimal wardrobe — silk blouses/knit, tailored trousers/skirt/jeans, heels/loafers/boots, blazer + wool coat, belt/bag for office-cool/wedding-cold/concert-hot/coffee-mild.",
    wardrobe: [
      g("b12-t-top1", "top", ["white"], 4, { subtype: "blouse", fit: "tailored", ...fab("silk") }),
      g("b12-t-top2", "top", ["black"], 4, { subtype: "blouse", fit: "slim", ...fab("lace") }),
      g("b12-t-top3", "top", ["navy"], 3, { subtype: "sweater", fit: "slim", ...fab("knit") }),
      g("b12-t-top4", "top", ["red"], 3, { subtype: "sweater", fit: "skin-tight", ...fab("velvet") }),
      g("b12-t-bot1", "bottom", ["black"], 4, { subtype: "trousers", fit: "tailored", ...fab("wool") }),
      g("b12-t-bot2", "bottom", ["navy"], 4, { subtype: "skirt", fit: "slim", ...fab("silk") }),
      g("b12-t-bot3", "bottom", ["black"], 4, { subtype: "trousers", fit: "tailored", ...fab("velvet") }),
      g("b12-t-bot4", "bottom", ["blue"], 2, { subtype: "jeans", fit: "slim", ...fab("denim") }),
      g("b12-t-shoe1", "shoes", ["black"], 4, { subtype: "heels" }),
      g("b12-t-shoe2", "shoes", ["black"], 3, { subtype: "loafers", ...fab("leather") }),
      g("b12-t-shoe3", "shoes", ["black"], 4, { subtype: "boot", ...fab("leather") }),
      g("b12-t-coat1", "outerwear", ["black"], 4, { subtype: "blazer", fit: "tailored", ...fab("wool") }),
      g("b12-t-coat2", "outerwear", ["grey"], 3, { subtype: "coat", fit: "tailored", ...fab("wool") }),
      g("b12-t-acc1", "accessory", ["black"], 3, { subtype: "bag", ...fab("leather") }),
      g("b12-t-acc2", "accessory", ["brown"], 3, { subtype: "belt", ...fab("leather") }),
      g("b12-t-dress1", "dress", ["black"], 4, { subtype: "dress", fit: "tailored", ...fab("velvet") }),
    ],
  },
  {
    name: "Boho Luxe",
    blurb: "Patterned daytime-to-evening boho — floral silk/chiffon blouses, knit, jeans/shorts/skirt, boots/sandals/sneakers, leather jacket, hat/scarf/bag for date-rain/coffee/concert/errands.",
    wardrobe: [
      g("b12-b-top1", "top", ["purple"], 3, { subtype: "blouse", pattern: "floral", fit: "relaxed", ...fab("silk") }),
      g("b12-b-top2", "top", ["pink"], 2, { subtype: "blouse", pattern: "floral", fit: "relaxed", ...fab("chiffon") }),
      g("b12-b-top3", "top", ["cream"], 2, { subtype: "sweater", fit: "relaxed", ...fab("knit") }),
      g("b12-b-top4", "top", ["teal"], 2, { subtype: "t-shirt", fit: "regular", ...fab("cotton") }),
      g("b12-b-bot1", "bottom", ["blue"], 2, { subtype: "jeans", fit: "relaxed", ...fab("denim") }),
      g("b12-b-bot2", "bottom", ["green"], 2, { subtype: "shorts", fit: "regular", ...fab("cotton") }),
      g("b12-b-bot3", "bottom", ["cream"], 3, { subtype: "skirt", fit: "relaxed", ...fab("linen") }),
      g("b12-b-shoe1", "shoes", ["brown"], 3, { subtype: "boot", ...fab("leather") }),
      g("b12-b-shoe2", "shoes", ["tan"], 2, { subtype: "sandals", ...fab("leather") }),
      g("b12-b-shoe3", "shoes", ["white"], 2, { subtype: "sneakers", ...fab("canvas") }),
      g("b12-b-coat1", "outerwear", ["brown"], 3, { subtype: "jacket", fit: "boxy", ...fab("leather") }),
      g("b12-b-acc1", "accessory", ["brown"], 2, { subtype: "hat", ...fab("cotton") }),
      g("b12-b-acc2", "accessory", ["tan"], 2, { subtype: "bag", ...fab("leather") }),
      g("b12-b-acc3", "accessory", ["grey"], 2, { subtype: "scarf", ...fab("knit") }),
      g("b12-b-dress1", "dress", ["red"], 3, { subtype: "dress", fit: "relaxed", ...fab("chiffon") }),
    ],
  },
];

const CASES: Array<{ occasion: Occasion; tempC: number; rain?: boolean; seed: number }> = [
  { occasion: "office", tempC: 18, seed: 121 },
  { occasion: "errands", tempC: 26, seed: 122 },
  { occasion: "airport", tempC: 8, seed: 123 },
  { occasion: "beach", tempC: 30, seed: 124 },
  { occasion: "coffee", tempC: 22, seed: 125 },
  { occasion: "date", tempC: 16, rain: true, seed: 126 },
  { occasion: "wedding", tempC: 12, seed: 127 },
  { occasion: "work-from-home", tempC: 12, seed: 128 },
  { occasion: "concert", tempC: 28, seed: 129 },
  { occasion: "yoga", tempC: 30, seed: 130 },
];

const SPARSE: Array<{ name: string; occasion: Occasion; tempC: number; rain?: boolean; wardrobe: Garment[] }> = [
  {
    name: "office cool sandals",
    occasion: "office",
    tempC: 18,
    wardrobe: [g("b12-sp-of-t", "top", ["white"], 4, { subtype: "blouse" }), g("b12-sp-of-b", "bottom", ["black"], 4, { subtype: "trousers" }), g("b12-sp-of-s", "shoes", ["tan"], 2, { subtype: "sandals", ...fab("leather") })],
  },
  {
    name: "airport 8 shorts",
    occasion: "airport",
    tempC: 8,
    wardrobe: [g("b12-sp-ap-t", "top", ["cream"], 3, { subtype: "sweater", ...fab("knit") }), g("b12-sp-ap-b", "bottom", ["blue"], 2, { subtype: "shorts" }), g("b12-sp-ap-s", "shoes", ["white"], 2, { subtype: "sneakers", ...fab("canvas") })],
  },
  {
    name: "beach 30 boots",
    occasion: "beach",
    tempC: 30,
    wardrobe: [g("b12-sp-bc-t", "top", ["white"], 1, { subtype: "tank top" }), g("b12-sp-bc-b", "bottom", ["cream"], 2, { subtype: "shorts" }), g("b12-sp-bc-s", "shoes", ["brown"], 3, { subtype: "boot", ...fab("leather") })],
  },
  {
    name: "wedding 12 boots",
    occasion: "wedding",
    tempC: 12,
    wardrobe: [g("b12-sp-wd-t", "top", ["white"], 4, { subtype: "blouse", ...fab("silk") }), g("b12-sp-wd-b", "bottom", ["navy"], 4, { subtype: "skirt", fit: "slim", ...fab("silk") }), g("b12-sp-wd-s", "shoes", ["black"], 4, { subtype: "boot", ...fab("leather") })],
  },
  {
    name: "yoga 30 leather shoes",
    occasion: "yoga",
    tempC: 30,
    wardrobe: [g("b12-sp-yg-t", "top", ["teal"], 1, { subtype: "tank top" }), g("b12-sp-yg-b", "bottom", ["black"], 1, { subtype: "leggings" }), g("b12-sp-yg-s", "shoes", ["black"], 1, { subtype: "sneakers", ...fab("leather") })],
  },
  {
    name: "errands 26 pink+green",
    occasion: "errands",
    tempC: 26,
    wardrobe: [g("b12-sp-er-t", "top", ["pink"], 2, { subtype: "t-shirt" }), g("b12-sp-er-b", "bottom", ["green"], 2, { subtype: "shorts" }), g("b12-sp-er-s", "shoes", ["white"], 2, { subtype: "sneakers", ...fab("canvas") })],
  },
  {
    name: "wfh 12 tailored coat",
    occasion: "work-from-home",
    tempC: 12,
    wardrobe: [g("b12-sp-wf-t", "top", ["white"], 4, { subtype: "blouse" }), g("b12-sp-wf-b", "bottom", ["black"], 4, { subtype: "trousers" }), g("b12-sp-wf-c", "outerwear", ["tan"], 3, { subtype: "coat", fit: "tailored", ...fab("wool") }), g("b12-sp-wf-s", "shoes", ["black"], 4, { subtype: "heels" })],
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
  lines.push("# StyleMe — automated-oracle pack · batch 12");
  lines.push("");
  lines.push("**How to use:** skim each row. Reply with the row numbers you would **not** wear (thumbs-down) + borderlines.");
  lines.push("Every outfit is real `recommend()` output (top 3 per context, deduped) from 4 NEW wardrobes + 10 NEW contexts (office-cool, errands-hot, airport-cold, beach-hot, coffee-mild, date-rain, wedding-cold, wfh-cold, concert-hot, yoga-hot) + sparse 3-piece probes — no hand-picking. Pieces show subtype, fabric class, pattern, and fit where non-default.");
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
        userId: `oracle-b12-${arch.name}`,
        wardrobe: arch.wardrobe,
        context: {
          occasion: c.occasion,
          mood: "none",
          weather: { tempC: c.tempC, isRaining: !!c.rain },
          now: Date.UTC(2027, 7, 10 + c.seed),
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
      userId: `oracle-b12-sparse-${sp.name.replace(/\s+/g, "-")}`,
      wardrobe: sp.wardrobe,
      context: {
        occasion: sp.occasion,
        mood: "none",
        weather: { tempC: sp.tempC, isRaining: !!sp.rain },
        now: Date.UTC(2027, 7, 11),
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
