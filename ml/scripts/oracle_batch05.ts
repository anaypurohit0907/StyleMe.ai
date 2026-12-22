/**
 * T-225 — automated-oracle fresh pack (batch 05, home-stretch lie detector).
 *
 * First pack generated AFTER the whole perception stack landed:
 *   - T-161 raw 0..1 preprocessing fix, T-171 pattern/fit keys
 *   - T-162 subtype v2 (15-class head: blazer/blouse/boot/coat/dress/heel/
 *     jacket/jeans/sandal/shorts/skirt/sneaker/sweater/t-shirt/trousers)
 *   - T-107/T-188 fabric classes with engine thermal weighting (conf >= 0.6)
 *   - T-183 worn-robust slot head, T-214 street cutout
 *
 * Four NEW archetypes and NEW occasion×temp contexts never used in batch
 * 01–04, exercising v2 subtypes + fabric weighting, plus sparse 3-piece
 * regression probes. Judge-facing output omits engine score + reasons
 * (blind judging); fallback rows are marked `· least-bad` (F-B2 rubric).
 *
 *   npx vite-node ml/scripts/oracle_batch05.ts
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { emptyPreference } from "@styleme/schema";
import type { Garment, GarmentAttrs, Occasion, Slot } from "@styleme/schema";
import { recommend } from "../../packages/engine/src";

const OUT = "docs/ORACLE_PACKS/batch-05.md";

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

export const ARCHETYPES: Array<{ name: string; blurb: string; wardrobe: Garment[] }> = [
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

const CASES: Array<{ occasion: Occasion; tempC: number; seed: number }> = [
  { occasion: "office", tempC: 30, seed: 51 },   // hot office (never used)
  { occasion: "casual", tempC: 10, seed: 52 },   // cool casual
  { occasion: "date", tempC: 26, seed: 53 },     // warm date
  { occasion: "errands", tempC: 20, seed: 54 },  // mild errands
  { occasion: "party", tempC: 32, seed: 55 },    // hot party
  { occasion: "gym", tempC: 30, seed: 56 },      // hot gym
  { occasion: "beach", tempC: 16, seed: 57 },    // cool beach
  { occasion: "office", tempC: 2, seed: 58 },    // freezing office
];

const SPARSE: Array<{ name: string; occasion: Occasion; tempC: number; wardrobe: Garment[] }> = [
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
  return `${swatches(a.colors)} ${a.slot}·f${a.formality}${subtype}${fabric}`;
}

function main() {
  const lines: string[] = [];
  lines.push("# StyleMe — automated-oracle pack · batch 05");
  lines.push("");
  lines.push("**How to use:** skim each row. Reply with the row numbers you would **not** wear (thumbs-down) + borderlines.");
  lines.push("Every outfit is real `recommend()` output (top 3 per context, deduped) from 4 NEW wardrobes/contexts plus sparse 3-piece probes — no hand-picking. Pieces show subtype + fabric class where present (first pack on the v2 subtype set + fabric weighting). Engine score/reasons are deliberately omitted for blind judging.");
  lines.push("Rows marked `· least-bad` had no clean option in the wardrobe — rank them on **coherence**, not occasion fit (F-B2 rubric).");
  lines.push("");
  let n = 0;
  const seen = new Set<string>();
  for (const arch of ARCHETYPES) {
    lines.push(`## ${arch.name}`);
    lines.push(`_${arch.blurb}_`);
    lines.push("");
    lines.push("| # | Context | Pieces (swatch · slot · formality · subtype · fabric) |");
    lines.push("|---|---|---|");
    const byId = new Map(arch.wardrobe.map((x) => [x.id, x]));
    for (const c of CASES) {
      const res = recommend({
        userId: `oracle-b5-${arch.name}`,
        wardrobe: arch.wardrobe,
        context: {
          occasion: c.occasion,
          mood: "none",
          weather: { tempC: c.tempC, isRaining: false },
          now: Date.UTC(2027, 1, 20 + c.seed),
        },
        prefs: emptyPreference(),
        topK: 3,
      });
      for (const o of res.outfits) {
        const key = `${arch.name}:${[...o.garmentIds].sort().join("+")}`;
        if (seen.has(key)) continue;
        seen.add(key);
        n++;
        const pieces = o.garmentIds
          .map((id) => piece(byId.get(id)!))
          .join("; ");
        const ctx = res.meta.leastBadFallback
          ? `${c.occasion} ${c.tempC}° · least-bad`
          : `${c.occasion} ${c.tempC}°`;
        lines.push(`| ${n} | ${ctx} | ${pieces} |`);
      }
    }
    lines.push("");
  }

  lines.push("## Sparse 3-piece probes");
  lines.push("");
  lines.push("_Minimal wardrobes covering the silent-empty regression class — least-bad ranked where no clean option exists._");
  lines.push("");
  lines.push("| # | Context | Pieces (swatch · slot · formality · subtype · fabric) |");
  lines.push("|---|---|---|");
  for (const sp of SPARSE) {
    const byId = new Map(sp.wardrobe.map((x) => [x.id, x]));
    const res = recommend({
      userId: `oracle-b5-sparse-${sp.name.replace(/\s+/g, "-")}`,
      wardrobe: sp.wardrobe,
      context: {
        occasion: sp.occasion,
        mood: "none",
        weather: { tempC: sp.tempC, isRaining: false },
        now: Date.UTC(2027, 1, 21),
      },
      prefs: emptyPreference(),
      topK: 1,
    });
    for (const o of res.outfits) {
      n++;
      const pieces = o.garmentIds
        .map((id) => piece(byId.get(id)!))
        .join("; ");
      const spCtx = res.meta.leastBadFallback
        ? `${sp.occasion} ${sp.tempC}° · least-bad`
        : `${sp.occasion} ${sp.tempC}°`;
      lines.push(`| ${n} | ${spCtx} | ${pieces} |`);
    }
  }
  lines.push("");
  lines.push(`**Total outfits:** ${n} across 4 fresh wardrobes.`);
  lines.push("");
  lines.push("_Generated from `recommend()` on current main — do not hand-edit._");

  mkdirSync("docs/ORACLE_PACKS", { recursive: true });
  writeFileSync(OUT, lines.join("\n"));
  console.log(`wrote ${OUT} — ${n} outfits`);
}

main();
