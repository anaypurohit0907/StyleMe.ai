/**
 * T-106 — automated-oracle fresh pack (batch 04, lie detector).
 *
 * Anti-overfit test AFTER the T-100/T-102 engine waves (preferred taste pool
 * + severity-scaled fallback penalties + hard bans preserved in fallback +
 * least-bad pack markers). Four NEW archetypes, NEW wardrobes and NEW
 * occasion×temp contexts never used in batch-01/02/03, plus the same 7
 * sparse 3-piece regression probes (regression class — reuse is correct).
 * Judge-facing output deliberately omits engine score + reasons — judges
 * rate the outfit, not the engine's self-justification. Fallback rows are
 * marked `· least-bad` (F-B2 rubric: judge coherence, not occasion fit).
 *
 *   npx vite-node ml/scripts/oracle_batch04.ts
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { emptyPreference } from "@styleme/schema";
import type { Garment, GarmentAttrs, Occasion, Slot } from "@styleme/schema";
import { recommend } from "../../packages/engine/src";

const OUT = "docs/ORACLE_PACKS/batch-04.md";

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
    addedAt: Date.UTC(2027, 0, 1),
    lastWornAt: null,
    corrections: [],
  };
}

export const ARCHETYPES: Array<{ name: string; blurb: string; wardrobe: Garment[] }> = [
  {
    name: "Preppy",
    blurb: "Navy/white/camel — collars, chinos, loafers; structure plus one f2 tee.",
    wardrobe: [
      g("b4-p-top1", "top", ["white"], 4, { subtype: "button-down shirt" }),
      g("b4-p-top2", "top", ["cream"], 3, { subtype: "sweater" }),
      g("b4-p-top3", "top", ["navy"], 2, { subtype: "t-shirt" }),
      g("b4-p-bot1", "bottom", ["navy"], 4, { subtype: "trousers" }),
      g("b4-p-bot2", "bottom", ["tan"], 3, { subtype: "chinos" }),
      g("b4-p-bot3", "bottom", ["brown"], 4, { subtype: "skirt" }),
      g("b4-p-shoe1", "shoes", ["brown"], 4, { subtype: "loafers" }),
      g("b4-p-shoe2", "shoes", ["white"], 2, { subtype: "sneakers" }),
      g("b4-p-shoe3", "shoes", ["tan"], 2, { subtype: "sandals" }),
      g("b4-p-coat1", "outerwear", ["navy"], 4, { subtype: "blazer" }),
      g("b4-p-acc1", "accessory", ["tan"], 3, { subtype: "belt" }),
    ],
  },
  {
    name: "Indie",
    blurb: "Dark, muted f2 core — band tees, black denim, boots; f3 layers on top.",
    wardrobe: [
      g("b4-i-top1", "top", ["black"], 2, { subtype: "t-shirt" }),
      g("b4-i-top2", "top", ["grey"], 2, { subtype: "t-shirt" }),
      g("b4-i-top3", "top", ["brown"], 3, { subtype: "shirt" }),
      g("b4-i-bot1", "bottom", ["black"], 2, { subtype: "jeans" }),
      g("b4-i-bot2", "bottom", ["grey"], 2, { subtype: "jeans" }),
      g("b4-i-bot3", "bottom", ["black"], 3, { subtype: "trousers" }),
      g("b4-i-shoe1", "shoes", ["black"], 3, { subtype: "boots" }),
      g("b4-i-shoe2", "shoes", ["brown"], 3, { subtype: "boots" }),
      g("b4-i-shoe3", "shoes", ["grey"], 2, { subtype: "sneakers" }),
      g("b4-i-coat1", "outerwear", ["brown"], 3, { subtype: "coat" }),
      g("b4-i-acc1", "accessory", ["black"], 2, { subtype: "bag" }),
    ],
  },
  {
    name: "Athleisure",
    blurb: "f1–f2 everything — hoodies, joggers, a tank, sneakers; one f3 shell.",
    wardrobe: [
      g("b4-a-top1", "top", ["black"], 2, { subtype: "hoodie" }),
      g("b4-a-top2", "top", ["grey"], 2, { subtype: "sweatshirt" }),
      g("b4-a-top3", "top", ["green"], 1, { subtype: "t-shirt" }),
      g("b4-a-bot1", "bottom", ["black"], 2, { subtype: "joggers" }),
      g("b4-a-bot2", "bottom", ["grey"], 2, { subtype: "joggers" }),
      g("b4-a-bot3", "bottom", ["navy"], 2, { subtype: "leggings" }),
      g("b4-a-shoe1", "shoes", ["white"], 2, { subtype: "sneakers" }),
      g("b4-a-shoe2", "shoes", ["black"], 2, { subtype: "sneakers" }),
      g("b4-a-shoe3", "shoes", ["green"], 3, { subtype: "running shoes" }),
      g("b4-a-coat1", "outerwear", ["black"], 3, { subtype: "coat" }),
      g("b4-a-acc1", "accessory", ["grey"], 1, { subtype: "cap" }),
    ],
  },
  {
    name: "Creative",
    blurb: "Mixed f3–f4 with pops — blazer over a tee, colored trousers, statement accessories.",
    wardrobe: [
      g("b4-c-top1", "top", ["white"], 4, { subtype: "button-down shirt" }),
      g("b4-c-top2", "top", ["rust"], 3, { subtype: "sweater" }),
      g("b4-c-top3", "top", ["black"], 2, { subtype: "t-shirt" }),
      g("b4-c-bot1", "bottom", ["red"], 4, { subtype: "trousers" }),
      g("b4-c-bot2", "bottom", ["navy"], 4, { subtype: "trousers" }),
      g("b4-c-bot3", "bottom", ["black"], 3, { subtype: "trousers" }),
      g("b4-c-shoe1", "shoes", ["black"], 4, { subtype: "boots" }),
      g("b4-c-shoe2", "shoes", ["tan"], 3, { subtype: "flats" }),
      g("b4-c-shoe3", "shoes", ["red"], 3, { subtype: "heels" }),
      g("b4-c-coat1", "outerwear", ["black"], 4, { subtype: "blazer" }),
      g("b4-c-coat2", "outerwear", ["rust"], 3, { subtype: "coat" }),
      g("b4-c-acc1", "accessory", ["pink"], 3, { subtype: "scarf" }),
      g("b4-c-acc2", "accessory", ["yellow"], 3, { subtype: "watch" }),
    ],
  },
];

/** All occasion×temp pairs are fresh — none appears in batch-01/02/03 CASES. */
export const CASES: Array<{ occasion: Occasion; tempC: number; seed: number }> = [
  { occasion: "office", tempC: 8, seed: 41 },
  { occasion: "office", tempC: 25, seed: 42 },
  { occasion: "casual", tempC: 26, seed: 43 },
  { occasion: "date", tempC: 10, seed: 44 },
  { occasion: "errands", tempC: 35, seed: 45 },
  { occasion: "gym", tempC: 8, seed: 46 },
  { occasion: "beach", tempC: 22, seed: 47 },
  { occasion: "party", tempC: 28, seed: 48 },
];

/** Same 7 silent-empty regression probes as batch-03 (regression class — reuse). */
export const SPARSE: Array<{ name: string; occasion: Occasion; tempC: number; wardrobe: Garment[] }> = [
  {
    name: "office all-f2",
    occasion: "office",
    tempC: 12,
    wardrobe: [g("b4-sp-o-t", "top", ["white"], 2), g("b4-sp-o-b", "bottom", ["black"], 2), g("b4-sp-o-s", "shoes", ["white"], 2)],
  },
  {
    name: "casual all-f4",
    occasion: "casual",
    tempC: 18,
    wardrobe: [g("b4-sp-c-t", "top", ["white"], 4), g("b4-sp-c-b", "bottom", ["black"], 4), g("b4-sp-c-s", "shoes", ["black"], 4)],
  },
  {
    name: "gym f3 bottom",
    occasion: "gym",
    tempC: 22,
    wardrobe: [g("b4-sp-g-t", "top", ["white"], 2), g("b4-sp-g-b", "bottom", ["grey"], 3), g("b4-sp-g-s", "shoes", ["white"], 2)],
  },
  {
    name: "beach f3 top",
    occasion: "beach",
    tempC: 28,
    wardrobe: [g("b4-sp-be-t", "top", ["white"], 3), g("b4-sp-be-b", "bottom", ["navy"], 2), g("b4-sp-be-s", "shoes", ["white"], 2)],
  },
  {
    name: "casual pink+green",
    occasion: "casual",
    tempC: 18,
    wardrobe: [g("b4-sp-pg-t", "top", ["pink"], 2), g("b4-sp-pg-b", "bottom", ["green"], 2), g("b4-sp-pg-s", "shoes", ["white"], 2)],
  },
  {
    name: "errands 28 f3 shoes",
    occasion: "errands",
    tempC: 28,
    wardrobe: [g("b4-sp-er-t", "top", ["white"], 2), g("b4-sp-er-b", "bottom", ["navy"], 2), g("b4-sp-er-s", "shoes", ["red"], 3)],
  },
  {
    name: "date teal+red",
    occasion: "date",
    tempC: 20,
    wardrobe: [g("b4-sp-tr-t", "top", ["teal"], 3), g("b4-sp-tr-b", "bottom", ["red"], 3), g("b4-sp-tr-s", "shoes", ["black"], 3)],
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
  lines.push("# StyleMe — automated-oracle pack · batch 04");
  lines.push("");
  lines.push("**How to use:** skim each row. Reply with the row numbers you would **not** wear (thumbs-down) + borderlines.");
  lines.push("Every outfit is real `recommend()` output (top 3 per context, deduped) from 4 NEW wardrobes/contexts plus sparse 3-piece probes — no hand-picking. Engine score/reasons are deliberately omitted for blind judging.");
  lines.push("Rows marked `· least-bad` had no clean option in the wardrobe — rank them on **coherence**, not occasion fit (F-B2 rubric).");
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
        userId: `oracle-b4-${arch.name}`,
        wardrobe: arch.wardrobe,
        context: {
          occasion: c.occasion,
          mood: "none",
          weather: { tempC: c.tempC, isRaining: false },
          now: Date.UTC(2027, 0, 20 + c.seed),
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
            const g = byId.get(id)!;
            const a = g.attrs;
            return `${swatches(a.colors)} ${a.slot}·f${a.formality}`;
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
  lines.push("");
  lines.push("_Minimal wardrobes covering the silent-empty regression class — least-bad ranked where no clean option exists._");
  lines.push("");
  lines.push("| # | Context | Pieces (swatch · slot · formality) |");
  lines.push("|---|---|---|");
  for (const sp of SPARSE) {
    const byId = new Map(sp.wardrobe.map((x) => [x.id, x]));
    const res = recommend({
      userId: `oracle-b4-sparse-${sp.name.replace(/\s+/g, "-")}`,
      wardrobe: sp.wardrobe,
      context: {
        occasion: sp.occasion,
        mood: "none",
        weather: { tempC: sp.tempC, isRaining: false },
        now: Date.UTC(2027, 0, 21),
      },
      prefs: emptyPreference(),
      topK: 1,
    });
    for (const o of res.outfits) {
      n++;
      const pieces = o.garmentIds
        .map((id) => {
          const g = byId.get(id)!;
          const a = g.attrs;
          return `${swatches(a.colors)} ${a.slot}·f${a.formality}`;
        })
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
