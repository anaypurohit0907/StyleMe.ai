/**
 * T-098 — automated-oracle fresh pack (batch 03, lie detector).
 *
 * Anti-overfit test AFTER T-097/T-100 tuning: four NEW archetypes, NEW
 * wardrobes and NEW contexts never used in batch-01/batch-02, plus a
 * sparse 3-piece probe section covering the silent-empty regression class.
 * Judge-facing output deliberately omits engine score + reasons — judges
 * rate the outfit, not the engine's self-justification.
 *
 *   npx vite-node ml/scripts/oracle_batch03.ts
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { emptyPreference } from "@styleme/schema";
import type { Garment, GarmentAttrs, Occasion, Slot } from "@styleme/schema";
import { recommend } from "../../packages/engine/src";

const OUT = "docs/ORACLE_PACKS/batch-03.md";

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
    name: "Workwear",
    blurb: "Smart office pieces — tailoring, neutrals, clean lines.",
    wardrobe: [
      g("b3-w-top1", "top", ["white"], 4, { subtype: "button-down shirt" }),
      g("b3-w-top2", "top", ["cream"], 3, { subtype: "blouse" }),
      g("b3-w-top3", "top", ["grey"], 3, { subtype: "sweater" }),
      g("b3-w-bot1", "bottom", ["navy"], 4, { subtype: "trousers" }),
      g("b3-w-bot2", "bottom", ["black"], 3, { subtype: "trousers" }),
      g("b3-w-bot3", "bottom", ["grey"], 3, { subtype: "skirt" }),
      g("b3-w-shoe1", "shoes", ["black"], 4, { subtype: "loafers" }),
      g("b3-w-shoe2", "shoes", ["tan"], 3, { subtype: "flats" }),
      g("b3-w-shoe3", "shoes", ["white"], 2, { subtype: "sneakers" }),
      g("b3-w-coat1", "outerwear", ["navy"], 4, { subtype: "blazer" }),
      g("b3-w-coat2", "outerwear", ["tan"], 3, { subtype: "trench" }),
      g("b3-w-dress1", "dress", ["navy"], 4, { subtype: "shift dress" }),
      g("b3-w-acc1", "accessory", ["black"], 3, { subtype: "watch" }),
      g("b3-w-acc2", "accessory", ["brown"], 3, { subtype: "bag" }),
    ],
  },
  {
    name: "Weekend",
    blurb: "Casual practical wardrobe — tees, denim, sneakers.",
    wardrobe: [
      g("b3-k-top1", "top", ["white"], 2, { subtype: "t-shirt" }),
      g("b3-k-top2", "top", ["grey"], 2, { subtype: "sweatshirt", fit: "relaxed" }),
      g("b3-k-top3", "top", ["blue"], 2, { subtype: "shirt" }),
      g("b3-k-bot1", "bottom", ["navy"], 2, { subtype: "jeans" }),
      g("b3-k-bot2", "bottom", ["tan"], 2, { subtype: "chinos" }),
      g("b3-k-bot3", "bottom", ["black"], 2, { subtype: "shorts" }),
      g("b3-k-shoe1", "shoes", ["white"], 2, { subtype: "sneakers" }),
      g("b3-k-shoe2", "shoes", ["tan"], 2, { subtype: "sandals" }),
      g("b3-k-shoe3", "shoes", ["black"], 2, { subtype: "sneakers" }),
      g("b3-k-coat1", "outerwear", ["grey"], 2, { subtype: "hoodie" }),
      g("b3-k-coat2", "outerwear", ["navy"], 2, { subtype: "bomber jacket" }),
      g("b3-k-acc1", "accessory", ["black"], 1, { subtype: "cap" }),
      g("b3-k-acc2", "accessory", ["tan"], 2, { subtype: "bag" }),
    ],
  },
  {
    name: "Bohemian",
    blurb: "Warm earthy pieces — rust, cream, brown, flowing shapes.",
    wardrobe: [
      g("b3-b-top1", "top", ["cream"], 2, { subtype: "peasant blouse" }),
      g("b3-b-top2", "top", ["rust"], 2, { subtype: "sweater", fit: "relaxed" }),
      g("b3-b-top3", "top", ["teal"], 2, { subtype: "blouse" }),
      g("b3-b-bot1", "bottom", ["brown"], 2, { subtype: "maxi skirt" }),
      g("b3-b-bot2", "bottom", ["tan"], 2, { subtype: "wide pants" }),
      g("b3-b-bot3", "bottom", ["rust"], 2, { subtype: "skirt" }),
      g("b3-b-shoe1", "shoes", ["brown"], 2, { subtype: "sandals" }),
      g("b3-b-shoe2", "shoes", ["tan"], 2, { subtype: "sandals" }),
      g("b3-b-shoe3", "shoes", ["rust"], 2, { subtype: "boots" }),
      g("b3-b-coat1", "outerwear", ["brown"], 2, { subtype: "cardigan" }),
      g("b3-b-coat2", "outerwear", ["cream"], 2, { subtype: "kimono" }),
      g("b3-b-dress1", "dress", ["pink"], 2, { subtype: "maxi dress", pattern: "floral" }),
      g("b3-b-dress2", "dress", ["rust"], 3, { subtype: "wrap dress" }),
      g("b3-b-acc1", "accessory", ["brown"], 2, { subtype: "hat" }),
      g("b3-b-acc2", "accessory", ["rust"], 2, { subtype: "scarf" }),
    ],
  },
  {
    name: "Monochrome",
    blurb: "Black, white and grey only — contrast and tailoring.",
    wardrobe: [
      g("b3-m-top1", "top", ["white"], 3, { subtype: "shirt" }),
      g("b3-m-top2", "top", ["black"], 3, { subtype: "t-shirt" }),
      g("b3-m-top3", "top", ["grey"], 3, { subtype: "knit top" }),
      g("b3-m-bot1", "bottom", ["black"], 3, { subtype: "trousers" }),
      g("b3-m-bot2", "bottom", ["grey"], 3, { subtype: "skirt" }),
      g("b3-m-bot3", "bottom", ["black"], 3, { subtype: "jeans" }),
      g("b3-m-shoe1", "shoes", ["black"], 4, { subtype: "loafers" }),
      g("b3-m-shoe2", "shoes", ["white"], 2, { subtype: "sneakers" }),
      g("b3-m-shoe3", "shoes", ["black"], 5, { subtype: "heels" }),
      g("b3-m-coat1", "outerwear", ["black"], 4, { subtype: "blazer" }),
      g("b3-m-coat2", "outerwear", ["grey"], 3, { subtype: "coat" }),
      g("b3-m-dress1", "dress", ["black"], 4, { subtype: "shift dress" }),
      g("b3-m-acc1", "accessory", ["black"], 3, { subtype: "watch" }),
      g("b3-m-acc2", "accessory", ["grey"], 3, { subtype: "scarf" }),
    ],
  },
];

export const CASES: Array<{ occasion: Occasion; tempC: number; seed: number }> = [
  { occasion: "office", tempC: 15, seed: 31 },
  { occasion: "casual", tempC: 22, seed: 32 },
  { occasion: "date", tempC: 24, seed: 33 },
  { occasion: "errands", tempC: 14, seed: 34 },
  { occasion: "party", tempC: 20, seed: 35 },
  { occasion: "gym", tempC: 18, seed: 36 },
  { occasion: "beach", tempC: 32, seed: 37 },
  { occasion: "office", tempC: 6, seed: 38 },
];

export const SPARSE: Array<{ name: string; occasion: Occasion; tempC: number; wardrobe: Garment[] }> = [
  {
    name: "office all-f2",
    occasion: "office",
    tempC: 12,
    wardrobe: [g("b3-sp-o-t", "top", ["white"], 2), g("b3-sp-o-b", "bottom", ["black"], 2), g("b3-sp-o-s", "shoes", ["white"], 2)],
  },
  {
    name: "casual all-f4",
    occasion: "casual",
    tempC: 18,
    wardrobe: [g("b3-sp-c-t", "top", ["white"], 4), g("b3-sp-c-b", "bottom", ["black"], 4), g("b3-sp-c-s", "shoes", ["black"], 4)],
  },
  {
    name: "gym f3 bottom",
    occasion: "gym",
    tempC: 22,
    wardrobe: [g("b3-sp-g-t", "top", ["white"], 2), g("b3-sp-g-b", "bottom", ["grey"], 3), g("b3-sp-g-s", "shoes", ["white"], 2)],
  },
  {
    name: "beach f3 top",
    occasion: "beach",
    tempC: 28,
    wardrobe: [g("b3-sp-be-t", "top", ["white"], 3), g("b3-sp-be-b", "bottom", ["navy"], 2), g("b3-sp-be-s", "shoes", ["white"], 2)],
  },
  {
    name: "casual pink+green",
    occasion: "casual",
    tempC: 18,
    wardrobe: [g("b3-sp-pg-t", "top", ["pink"], 2), g("b3-sp-pg-b", "bottom", ["green"], 2), g("b3-sp-pg-s", "shoes", ["white"], 2)],
  },
  {
    name: "errands 28 f3 shoes",
    occasion: "errands",
    tempC: 28,
    wardrobe: [g("b3-sp-er-t", "top", ["white"], 2), g("b3-sp-er-b", "bottom", ["navy"], 2), g("b3-sp-er-s", "shoes", ["red"], 3)],
  },
  {
    name: "date teal+red",
    occasion: "date",
    tempC: 20,
    wardrobe: [g("b3-sp-tr-t", "top", ["teal"], 3), g("b3-sp-tr-b", "bottom", ["red"], 3), g("b3-sp-tr-s", "shoes", ["black"], 3)],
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

function main() {
  const lines: string[] = [];
  lines.push("# StyleMe — automated-oracle pack · batch 03");
  lines.push("");
  lines.push("**How to use:** skim each row. Reply with the row numbers you would **not** wear (thumbs-down) + borderlines.");
  lines.push("Every outfit is real `recommend()` output (top 3 per context, deduped) from 4 NEW wardrobes/contexts plus sparse 3-piece probes — no hand-picking. Engine score/reasons are deliberately omitted for blind judging.");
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
        userId: `oracle-b3-${arch.name}`,
        wardrobe: arch.wardrobe,
        context: {
          occasion: c.occasion,
          mood: "none",
          weather: { tempC: c.tempC, isRaining: false },
          now: Date.UTC(2026, 11, 20 + c.seed),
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
        const ctx = res.meta.leastBadFallback
          ? `${c.occasion} ${c.tempC}° · least-bad`
          : `${c.occasion} ${c.tempC}°`;
        lines.push(`| ${n} | ${ctx} | ${pieces} |`);
      }
    }
    lines.push("");
  }
  lines.push("## Sparse 3-piece probes");
  lines.push("_Minimal wardrobes covering the silent-empty regression class — least-bad ranked where no clean option exists._");
  lines.push("");
  lines.push("| # | Context | Pieces (swatch · slot · formality) |");
  lines.push("|---|---|---|");
  for (const sp of SPARSE) {
    const byId = new Map(sp.wardrobe.map((x) => [x.id, x]));
    const res = recommend({
      userId: `oracle-b3-sparse`,
      wardrobe: sp.wardrobe,
      context: {
        occasion: sp.occasion,
        mood: "none",
        weather: { tempC: sp.tempC, isRaining: false },
        now: Date.UTC(2026, 11, 20, 9),
      },
      prefs: emptyPreference(),
      topK: 3,
    });
    if (res.outfits.length === 0) {
      throw new Error(`sparse probe empty: ${sp.name}`);
    }
    const o = res.outfits[0]!;
    const key = `sparse:${[...o.garmentIds].sort().join("+")}`;
    if (seen.has(key)) continue;
    seen.add(key);
    n++;
    const pieces = o.garmentIds
      .map((id) => {
        const x = byId.get(id)!;
        return `${swatches(x.attrs.colors)} ${x.attrs.slot}·f${x.attrs.formality}`;
      })
      .join("; ");
    const spCtx = res.meta.leastBadFallback
      ? `${sp.occasion} ${sp.tempC}° · least-bad`
      : `${sp.occasion} ${sp.tempC}°`;
    lines.push(`| ${n} | ${spCtx} | ${pieces} |`);
  }
  lines.push("");
  lines.push(`**Total outfits:** ${n} across 4 fresh wardrobes + sparse probes.`);
  lines.push("");
  lines.push("_Generated by `ml/scripts/oracle_batch03.ts` (T-098). Blind pack — judges rate descriptors only._");

  mkdirSync("docs/ORACLE_PACKS", { recursive: true });
  writeFileSync(OUT, lines.join("\n") + "\n");
  console.log(`wrote ${OUT} — ${n} outfits`);
}

main();
