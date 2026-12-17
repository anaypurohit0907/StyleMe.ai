/**
 * T-093 — automated-oracle fresh pack (batch 02).
 *
 * Anti-overfit lie detector: four NEW wardrobes and NEW contexts (different
 * archetypes, colors, formality mixes, temperatures) so a rule tuned only to
 * batch-01's 16 verdicts has to generalize. Judge-facing output deliberately
 * omits engine score + reasons — judges rate the outfit, not the engine's
 * self-justification.
 *
 *   npx vite-node ml/scripts/oracle_batch02.ts
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { emptyPreference } from "@styleme/schema";
import type { Garment, GarmentAttrs, Occasion, Slot } from "@styleme/schema";
import { recommend } from "../../packages/engine/src";

const OUT = "docs/ORACLE_PACKS/batch-02.md";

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
    addedAt: Date.UTC(2026, 11, 1),
    lastWornAt: null,
    corrections: [],
  };
}

export const ARCHETYPES: Array<{ name: string; blurb: string; wardrobe: Garment[] }> = [
  {
    name: "Minimalist",
    blurb: "Quiet neutral wardrobe, few colors, clean lines.",
    wardrobe: [
      g("b2-m-top1", "top", ["white"], 3, { subtype: "t-shirt" }),
      g("b2-m-top2", "top", ["grey"], 3, { subtype: "sweater" }),
      g("b2-m-top3", "top", ["cream"], 2, { subtype: "t-shirt", fit: "relaxed" }),
      g("b2-m-bot1", "bottom", ["black"], 3, { subtype: "trousers" }),
      g("b2-m-bot2", "bottom", ["navy"], 2, { subtype: "jeans" }),
      g("b2-m-bot3", "bottom", ["grey"], 3, { subtype: "skirt" }),
      g("b2-m-shoe1", "shoes", ["black"], 4, { subtype: "loafers" }),
      g("b2-m-shoe2", "shoes", ["white"], 2, { subtype: "sneakers" }),
      g("b2-m-shoe3", "shoes", ["tan"], 3, { subtype: "flats" }),
      g("b2-m-coat1", "outerwear", ["navy"], 4, { subtype: "blazer" }),
      g("b2-m-coat2", "outerwear", ["grey"], 3, { subtype: "coat" }),
      g("b2-m-dress1", "dress", ["black"], 4, { subtype: "shift dress" }),
      g("b2-m-acc1", "accessory", ["black"], 3, { subtype: "watch" }),
      g("b2-m-acc2", "accessory", ["tan"], 3, { subtype: "belt" }),
    ],
  },
  {
    name: "Color-forward",
    blurb: "Bright warm and cool pieces — where clashes live.",
    wardrobe: [
      g("b2-c-top1", "top", ["orange"], 3, { subtype: "sweater" }),
      g("b2-c-top2", "top", ["yellow"], 2, { subtype: "t-shirt" }),
      g("b2-c-top3", "top", ["teal"], 3, { subtype: "button-down shirt" }),
      g("b2-c-top4", "top", ["pink"], 2, { subtype: "t-shirt", pattern: "striped" }),
      g("b2-c-bot1", "bottom", ["red"], 3, { subtype: "skirt" }),
      g("b2-c-bot2", "bottom", ["green"], 2, { subtype: "shorts" }),
      g("b2-c-bot3", "bottom", ["navy"], 3, { subtype: "jeans" }),
      g("b2-c-shoe1", "shoes", ["red"], 3, { subtype: "sneakers" }),
      g("b2-c-shoe2", "shoes", ["brown"], 4, { subtype: "dress shoes" }),
      g("b2-c-shoe3", "shoes", ["tan"], 2, { subtype: "sandals" }),
      g("b2-c-coat1", "outerwear", ["brown"], 3, { subtype: "coat" }),
      g("b2-c-dress1", "dress", ["pink"], 3, { subtype: "sundress", pattern: "floral" }),
      g("b2-c-acc1", "accessory", ["rust"], 3, { subtype: "scarf" }),
      g("b2-c-acc2", "accessory", ["brown"], 3, { subtype: "bag" }),
    ],
  },
  {
    name: "Sporty",
    blurb: "Athletic and relaxed pieces — gym and errands stress test.",
    wardrobe: [
      g("b2-s-top1", "top", ["black"], 2, { subtype: "tank top", fit: "relaxed" }),
      g("b2-s-top2", "top", ["grey"], 2, { subtype: "sweatshirt", fit: "oversized" }),
      g("b2-s-top3", "top", ["blue"], 2, { subtype: "t-shirt", fit: "regular" }),
      g("b2-s-bot1", "bottom", ["black"], 2, { subtype: "leggings", fit: "fitted" }),
      g("b2-s-bot2", "bottom", ["grey"], 2, { subtype: "shorts", fit: "relaxed" }),
      g("b2-s-bot3", "bottom", ["blue"], 3, { subtype: "track pants", fit: "relaxed" }),
      g("b2-s-shoe1", "shoes", ["white"], 2, { subtype: "running shoes" }),
      g("b2-s-shoe2", "shoes", ["black"], 2, { subtype: "sneakers" }),
      g("b2-s-shoe3", "shoes", ["red"], 3, { subtype: "sneakers" }),
      g("b2-s-coat1", "outerwear", ["black"], 2, { subtype: "zip hoodie" }),
      g("b2-s-coat2", "outerwear", ["grey"], 3, { subtype: "bomber jacket" }),
      g("b2-s-acc1", "accessory", ["black"], 1, { subtype: "cap" }),
      g("b2-s-acc2", "accessory", ["black"], 3, { subtype: "watch" }),
    ],
  },
  {
    name: "Evening",
    blurb: "Dressy pieces for parties and dates.",
    wardrobe: [
      g("b2-e-top1", "top", ["white"], 4, { subtype: "silk blouse" }),
      g("b2-e-top2", "top", ["black"], 4, { subtype: "button-down shirt" }),
      g("b2-e-top3", "top", ["red"], 4, { subtype: "blouse" }),
      g("b2-e-bot1", "bottom", ["black"], 4, { subtype: "trousers" }),
      g("b2-e-bot2", "bottom", ["navy"], 4, { subtype: "skirt" }),
      g("b2-e-shoe1", "shoes", ["black"], 5, { subtype: "heels" }),
      g("b2-e-shoe2", "shoes", ["white"], 2, { subtype: "sneakers" }),
      g("b2-e-shoe3", "shoes", ["tan"], 3, { subtype: "flats" }),
      g("b2-e-coat1", "outerwear", ["black"], 4, { subtype: "blazer" }),
      g("b2-e-coat2", "outerwear", ["cream"], 3, { subtype: "trench" }),
      g("b2-e-dress1", "dress", ["black"], 5, { subtype: "evening dress" }),
      g("b2-e-dress2", "dress", ["red"], 4, { subtype: "cocktail dress" }),
      g("b2-e-acc1", "accessory", ["black"], 4, { subtype: "clutch" }),
      g("b2-e-acc2", "accessory", ["tan"], 3, { subtype: "watch" }),
    ],
  },
];

export const CASES: Array<{ occasion: Occasion; tempC: number; seed: number }> = [
  { occasion: "office", tempC: 12, seed: 11 },
  { occasion: "casual", tempC: 18, seed: 12 },
  { occasion: "date", tempC: 20, seed: 13 },
  { occasion: "errands", tempC: 28, seed: 14 },
  { occasion: "party", tempC: 12, seed: 15 },
  { occasion: "gym", tempC: 22, seed: 16 },
  { occasion: "beach", tempC: 28, seed: 17 },
  { occasion: "office", tempC: 8, seed: 18 },
];

const SWATCH: Record<string, string> = {
  black: "⬛", white: "⬜", cream: "🟨", grey: "🩶", navy: "🟦", tan: "🟫",
  brown: "🟫", red: "🟥", orange: "🟧", yellow: "🟨", green: "🟩", teal: "🟩",
  blue: "🟦", purple: "🟪", pink: "🩷", rust: "🟧",
};

function swatches(colors: string[]): string {
  return colors.map((c) => `${SWATCH[c] ?? "▪️"} ${c}`).join(" + ");
}

function main() {
  const lines: string[] = [];
  lines.push("# StyleMe — automated-oracle pack · batch 02");
  lines.push("");
  lines.push("**How to use:** skim each row. Reply with the row numbers you would **not** wear (thumbs-down) + borderlines.");
  lines.push("Every outfit is real `recommend()` output (top 3 per context, deduped) from 4 fresh wardrobes/contexts — no hand-picking. Engine score/reasons are deliberately omitted for blind judging.");
  lines.push("");
  let n = 0;
  const seen = new Set<string>();
  for (const arch of ARCHETYPES) {
    lines.push(`## ${arch.name}`);
    lines.push(`_${arch.blurb}_`);
    lines.push("");
    lines.push("| # | Context | Pieces (swatch · slot · formality) |");
    lines.push("|---|---|---|");
    const byId = new Map(arch.wardrobe.map((x) => [x.id, x]));
    for (const c of CASES) {
      const res = recommend({
        userId: `oracle-b2-${arch.name}`,
        wardrobe: arch.wardrobe,
        context: {
          occasion: c.occasion,
          mood: "none",
          weather: { tempC: c.tempC, isRaining: false },
          now: Date.UTC(2026, 11, 17 + c.seed),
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
          .map((id) => {
            const x = byId.get(id)!;
            return `${swatches(x.attrs.colors)} ${x.attrs.slot}·f${x.attrs.formality}`;
          })
          .join("; ");
        lines.push(`| ${n} | ${c.occasion} ${c.tempC}° | ${pieces} |`);
      }
    }
    lines.push("");
  }
  lines.push(`**Total outfits:** ${n} across 4 fresh wardrobes.`);
  lines.push("");
  lines.push("_Generated by `ml/scripts/oracle_batch02.ts` (T-093). Blind pack — judges rate descriptors only._");

  mkdirSync("docs/ORACLE_PACKS", { recursive: true });
  writeFileSync(OUT, lines.join("\n") + "\n");
  console.log(`wrote ${OUT} — ${n} outfits`);
}

main();
