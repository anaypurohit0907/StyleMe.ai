/**
 * T-081 — Anay-as-oracle eval packs.
 *
 * Runs the real engine `recommend()` over four archetypal wardrobes and emits
 * a static Markdown report (swatch grid + reasons) that a human can skim in
 * ~5 minutes and thumb up/down per outfit. No device, no screenshots.
 *
 *   npx vite-node ml/scripts/oracle_packs.ts
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { emptyPreference } from "@styleme/schema";
import type { Garment, GarmentAttrs, Occasion, Slot } from "@styleme/schema";
import { paletteSwatch } from "@styleme/design";
import { recommend } from "../../packages/engine/src";

export const OUT = "docs/ORACLE_PACKS/batch-01.md";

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
    addedAt: Date.UTC(2026, 10, 1),
    lastWornAt: null,
    corrections: [],
  };
}

export const ARCHETYPES: Array<{ name: string; blurb: string; wardrobe: Garment[] }> = [
  {
    name: "Workwear-heavy",
    blurb: "Office week, tailored pieces, neutral core + one accent.",
    wardrobe: [
      g("w-top1", "top", ["white"], 4, { subtype: "button-down shirt" }),
      g("w-top2", "top", ["navy"], 4, { subtype: "button-down shirt" }),
      g("w-top3", "top", ["cream"], 3, { subtype: "sweater" }),
      g("w-bot1", "bottom", ["black"], 4, { subtype: "trousers" }),
      g("w-bot2", "bottom", ["grey"], 4, { subtype: "trousers" }),
      g("w-bot3", "bottom", ["navy"], 3, { subtype: "jeans" }),
      g("w-shoe1", "shoes", ["black"], 5, { subtype: "dress shoes" }),
      g("w-shoe2", "shoes", ["brown"], 4, { subtype: "loafers" }),
      g("w-shoe3", "shoes", ["white"], 2, { subtype: "sneakers" }),
      g("w-coat1", "outerwear", ["navy"], 4, { subtype: "blazer" }),
      g("w-coat2", "outerwear", ["tan"], 3, { subtype: "trench" }),
      g("w-acc1", "accessory", ["black"], 4, { subtype: "belt" }),
      g("w-acc2", "accessory", ["brown"], 3, { subtype: "watch" }),
      g("w-dress1", "dress", ["black"], 4, { subtype: "shift dress" }),
    ],
  },
  {
    name: "Street",
    blurb: "Relaxed fits, sneakers, hoodies, denim.",
    wardrobe: [
      g("s-top1", "top", ["black"], 2, { subtype: "t-shirt", fit: "oversized" }),
      g("s-top2", "top", ["white"], 2, { subtype: "t-shirt", fit: "relaxed" }),
      g("s-top3", "top", ["grey"], 2, { subtype: "sweatshirt", fit: "oversized" }),
      g("s-top4", "top", ["rust"], 2, { subtype: "t-shirt", fit: "regular" }),
      g("s-bot1", "bottom", ["black"], 2, { subtype: "joggers", fit: "relaxed" }),
      g("s-bot2", "bottom", ["blue"], 2, { subtype: "jeans", fit: "regular" }),
      g("s-bot3", "bottom", ["grey"], 2, { subtype: "shorts", fit: "relaxed" }),
      g("s-shoe1", "shoes", ["white"], 2, { subtype: "sneakers" }),
      g("s-shoe2", "shoes", ["black"], 2, { subtype: "running shoes" }),
      g("s-shoe3", "shoes", ["cream"], 2, { subtype: "sandals" }),
      g("s-coat1", "outerwear", ["black"], 2, { subtype: "bomber jacket" }),
      g("s-coat2", "outerwear", ["blue"], 2, { subtype: "denim jacket" }),
      g("s-acc1", "accessory", ["black"], 1, { subtype: "cap" }),
      g("s-acc2", "accessory", ["black"], 2, { subtype: "backpack" }),
    ],
  },
  {
    name: "All-neutral",
    blurb: "Black/white/cream/grey only — tests whether the engine finds variety without color.",
    wardrobe: [
      g("n-top1", "top", ["black"], 3, { subtype: "top" }),
      g("n-top2", "top", ["white"], 3, { subtype: "button-down shirt" }),
      g("n-top3", "top", ["cream"], 3, { subtype: "sweater" }),
      g("n-top4", "top", ["grey"], 2, { subtype: "t-shirt" }),
      g("n-bot1", "bottom", ["black"], 3, { subtype: "trousers" }),
      g("n-bot2", "bottom", ["cream"], 2, { subtype: "jeans" }),
      g("n-bot3", "bottom", ["grey"], 3, { subtype: "skirt" }),
      g("n-shoe1", "shoes", ["black"], 4, { subtype: "loafers" }),
      g("n-shoe2", "shoes", ["white"], 2, { subtype: "sneakers" }),
      g("n-shoe3", "shoes", ["tan"], 3, { subtype: "flats" }),
      g("n-coat1", "outerwear", ["black"], 3, { subtype: "coat" }),
      g("n-dress1", "dress", ["black"], 4, { subtype: "shift dress" }),
      g("n-acc1", "accessory", ["black"], 3, { subtype: "watch" }),
    ],
  },
  {
    name: "Eclectic",
    blurb: "Color, pattern, mixed formality — the hard case.",
    wardrobe: [
      g("e-top1", "top", ["rust"], 3, { subtype: "sweater", pattern: "solid" }),
      g("e-top2", "top", ["teal"], 2, { subtype: "t-shirt", pattern: "graphic" }),
      g("e-top3", "top", ["pink"], 3, { subtype: "button-down shirt", pattern: "striped" }),
      g("e-bot1", "bottom", ["green"], 2, { subtype: "shorts", pattern: "solid" }),
      g("e-bot2", "bottom", ["navy"], 3, { subtype: "jeans", pattern: "solid" }),
      g("e-bot3", "bottom", ["yellow"], 3, { subtype: "skirt", pattern: "floral" }),
      g("e-shoe1", "shoes", ["red"], 3, { subtype: "sneakers" }),
      g("e-shoe2", "shoes", ["brown"], 4, { subtype: "dress shoes" }),
      g("e-shoe3", "shoes", ["tan"], 2, { subtype: "sandals" }),
      g("e-coat1", "outerwear", ["purple"], 3, { subtype: "coat" }),
      g("e-dress1", "dress", ["orange"], 3, { subtype: "sundress", pattern: "floral" }),
      g("e-acc1", "accessory", ["teal"], 3, { subtype: "scarf" }),
      g("e-acc2", "accessory", ["brown"], 3, { subtype: "bag" }),
    ],
  },
];

export const CASES: Array<{ occasion: Occasion; tempC: number; seed: number }> = [
  { occasion: "office", tempC: 16, seed: 1 },
  { occasion: "casual", tempC: 22, seed: 2 },
  { occasion: "date", tempC: 18, seed: 3 },
  { occasion: "errands", tempC: 26, seed: 4 },
  { occasion: "party", tempC: 14, seed: 5 },
  { occasion: "gym", tempC: 24, seed: 6 },
  { occasion: "beach", tempC: 30, seed: 7 },
  { occasion: "office", tempC: 6, seed: 8 },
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
  lines.push("# StyleMe — Anay oracle packs · batch 01");
  lines.push("");
  lines.push("**How to use:** skim each row. Reply with the row numbers you would **not** wear (thumb-down).");
  lines.push("Every outfit is real `recommend()` output (top 3 per context, deduped) from the 4 wardrobes below — no hand-picking.");
  lines.push("");
  let n = 0;
  const seen = new Set<string>();
  for (const arch of ARCHETYPES) {
    lines.push(`## ${arch.name}`);
    lines.push(`_${arch.blurb}_`);
    lines.push("");
    lines.push("| # | Context | Pieces (swatch · slot · formality) | Score | Engine reason |");
    lines.push("|---|---|---|---|---|");
    const byId = new Map(arch.wardrobe.map((x) => [x.id, x]));
    for (const c of CASES) {
      const res = recommend({
        userId: `oracle-${arch.name}`,
        wardrobe: arch.wardrobe,
        context: {
          occasion: c.occasion,
          mood: "none",
          weather: { tempC: c.tempC, isRaining: false },
          now: Date.UTC(2026, 11, 16 + c.seed),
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
        const why = o.reasons
          .filter((r) => r.rule !== "completeness")
          .sort((a, b) => Math.abs(b.score) - Math.abs(a.score))
          .slice(0, 2)
          .map((r) => r.text)
          .join(" ");
        lines.push(
          `| ${n} | ${c.occasion} ${c.tempC}° | ${pieces} | ${o.score.toFixed(2)} | ${why.replace(/\|/g, "/")} |`,
        );
      }
    }
    lines.push("");
  }
  lines.push(`**Total outfits:** ${n} across 4 wardrobes.`);
  lines.push("");
  lines.push("_Generated by `ml/scripts/oracle_packs.ts` (T-081). Thumb-downs become T-077/T-078 findings._");

  mkdirSync("docs/ORACLE_PACKS", { recursive: true });
  writeFileSync(OUT, lines.join("\n") + "\n");
  console.log(`wrote ${OUT} — ${n} outfits`);
}

if (import.meta.main) main();
