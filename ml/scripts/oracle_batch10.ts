/**
 * batch-10 — automated-oracle fresh-exploration pack (Anay rotation: 2 fresh + 1 regression).
 *
 * Fresh archetypes + NEW occasion×temp×rain contexts (hiking-rain, sick-day, casual, brunch, coffee-cold, date-night-rain, work-rain, wedding-hot, interview-rain, night-out-cold-rain) + new dimensions
 * (pattern, fit, season, formality extremes) exercising the shipped stack:
 * Nightowl default, T-162 subtype v2, T-107/T-188 fabric weighting, T-265 ΔE
 * contrast, T-229 wave rules (heat/cold fabrics, gym, clash gate, navy+black,
 * indoor hats), T-246 sneaker gate, T-167 sandal cold fix.
 *
 * Judge-facing output omits engine score + reasons (blind judging); fallback
 * rows are marked `· least-bad` (F-B2 rubric).
 *
 *   npx vite-node ml/scripts/oracle_batch10.ts
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { emptyPreference } from "@styleme/schema";
import type { Garment, GarmentAttrs, Occasion, Slot } from "@styleme/schema";
import { recommend } from "../../packages/engine/src";

const OUT = "docs/ORACLE_PACKS/batch-10.md";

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
    name: "Hiking Trail",
    blurb: "Trail/outdoor active wardrobe — tees, knit layer, leggings/shorts/jeans, running shoes/boots, cotton jackets, cap and scarf.",
    wardrobe: [
      g("b10-h-top1", "top", ["teal"], 1, { subtype: "t-shirt", fit: "regular", ...fab("cotton") }),
      g("b10-h-top2", "top", ["grey"], 2, { subtype: "sweater", fit: "relaxed", ...fab("knit") }),
      g("b10-h-top3", "top", ["black"], 2, { subtype: "t-shirt", fit: "slim", ...fab("cotton") }),
      g("b10-h-bot1", "bottom", ["black"], 1, { subtype: "leggings", fit: "skin-tight", ...fab("knit") }),
      g("b10-h-bot2", "bottom", ["grey"], 2, { subtype: "shorts", fit: "regular", ...fab("cotton") }),
      g("b10-h-bot3", "bottom", ["blue"], 2, { subtype: "jeans", fit: "relaxed", ...fab("denim") }),
      g("b10-h-shoe1", "shoes", ["white"], 1, { subtype: "running shoes", ...fab("canvas") }),
      g("b10-h-shoe2", "shoes", ["brown"], 3, { subtype: "boot", ...fab("leather") }),
      g("b10-h-shoe3", "shoes", ["black"], 2, { subtype: "sneakers", ...fab("leather") }),
      g("b10-h-coat1", "outerwear", ["black"], 2, { subtype: "jacket", fit: "relaxed", ...fab("cotton") }),
      g("b10-h-coat2", "outerwear", ["teal"], 2, { subtype: "jacket", fit: "boxy", ...fab("cotton") }),
      g("b10-h-acc1", "accessory", ["black"], 1, { subtype: "hat", ...fab("cotton") }),
      g("b10-h-acc2", "accessory", ["grey"], 2, { subtype: "scarf", ...fab("knit") }),
    ],
  },
  {
    name: "Weekend Brunch",
    blurb: "Daytime brunch/casual wardrobe — linen/cotton/chiffon blouses, skirts/trousers/jeans/shorts, sandals/sneakers/loafers, light jacket and totes.",
    wardrobe: [
      g("b10-b-top1", "top", ["white"], 3, { subtype: "blouse", fit: "relaxed", ...fab("linen") }),
      g("b10-b-top2", "top", ["cream"], 3, { subtype: "sweater", fit: "relaxed", ...fab("knit") }),
      g("b10-b-top3", "top", ["blue"], 2, { subtype: "t-shirt", fit: "regular", ...fab("cotton") }),
      g("b10-b-top4", "top", ["pink"], 3, { subtype: "blouse", pattern: "floral", fit: "relaxed", ...fab("chiffon") }),
      g("b10-b-bot1", "bottom", ["cream"], 3, { subtype: "skirt", fit: "relaxed", ...fab("linen") }),
      g("b10-b-bot2", "bottom", ["blue"], 3, { subtype: "trousers", fit: "wide-leg", ...fab("linen") }),
      g("b10-b-bot3", "bottom", ["blue"], 2, { subtype: "jeans", fit: "relaxed", ...fab("denim") }),
      g("b10-b-bot4", "bottom", ["green"], 2, { subtype: "shorts", fit: "regular", ...fab("cotton") }),
      g("b10-b-shoe1", "shoes", ["tan"], 3, { subtype: "sandals", ...fab("leather") }),
      g("b10-b-shoe2", "shoes", ["white"], 2, { subtype: "sneakers", ...fab("canvas") }),
      g("b10-b-shoe3", "shoes", ["brown"], 3, { subtype: "loafers", ...fab("leather") }),
      g("b10-b-coat1", "outerwear", ["cream"], 3, { subtype: "jacket", fit: "relaxed", ...fab("cotton") }),
      g("b10-b-acc1", "accessory", ["tan"], 2, { subtype: "bag", ...fab("canvas") }),
      g("b10-b-acc2", "accessory", ["yellow"], 2, { subtype: "bag", ...fab("leather") }),
    ],
  },
  {
    name: "Winter Work",
    blurb: "Cold-weather office capsule — silk/cotton blouses, knit sweaters, wool trousers/skirt, heels/loafers/boots, blazer + wool coats, belt and bag.",
    wardrobe: [
      g("b10-w-top1", "top", ["white"], 4, { subtype: "blouse", fit: "tailored", ...fab("silk") }),
      g("b10-w-top2", "top", ["navy"], 3, { subtype: "blouse", fit: "regular", ...fab("cotton") }),
      g("b10-w-top3", "top", ["black"], 3, { subtype: "sweater", fit: "slim", ...fab("knit") }),
      g("b10-w-top4", "top", ["cream"], 3, { subtype: "sweater", fit: "relaxed", ...fab("knit") }),
      g("b10-w-bot1", "bottom", ["black"], 4, { subtype: "trousers", fit: "tailored", ...fab("wool") }),
      g("b10-w-bot2", "bottom", ["grey"], 3, { subtype: "trousers", fit: "wide-leg", ...fab("wool") }),
      g("b10-w-bot3", "bottom", ["navy"], 4, { subtype: "skirt", fit: "slim", ...fab("wool") }),
      g("b10-w-shoe1", "shoes", ["black"], 4, { subtype: "heels" }),
      g("b10-w-shoe2", "shoes", ["black"], 3, { subtype: "loafers", ...fab("leather") }),
      g("b10-w-shoe3", "shoes", ["black"], 4, { subtype: "boot", ...fab("leather") }),
      g("b10-w-coat1", "outerwear", ["navy"], 4, { subtype: "blazer", fit: "tailored", ...fab("wool") }),
      g("b10-w-coat2", "outerwear", ["grey"], 3, { subtype: "coat", fit: "tailored", ...fab("wool") }),
      g("b10-w-coat3", "outerwear", ["black"], 4, { subtype: "coat", fit: "tailored", ...fab("wool") }),
      g("b10-w-acc1", "accessory", ["brown"], 3, { subtype: "belt", ...fab("leather") }),
      g("b10-w-acc2", "accessory", ["black"], 3, { subtype: "bag", ...fab("leather") }),
    ],
  },
  {
    name: "Night Out Glam",
    blurb: "Evening wardrobe — lace/silk/velvet tops, velvet trousers/silk skirt, heels/sandals/boots, blazer/leather jackets, dresses and bag for wedding/night-out/date-night.",
    wardrobe: [
      g("b10-n-top1", "top", ["black"], 4, { subtype: "blouse", fit: "slim", ...fab("lace") }),
      g("b10-n-top2", "top", ["red"], 3, { subtype: "sweater", fit: "skin-tight", ...fab("velvet") }),
      g("b10-n-top3", "top", ["purple"], 4, { subtype: "blouse", pattern: "floral", fit: "tailored", ...fab("silk") }),
      g("b10-n-top4", "top", ["white"], 3, { subtype: "blouse", fit: "tailored", ...fab("silk") }),
      g("b10-n-bot1", "bottom", ["black"], 4, { subtype: "trousers", fit: "tailored", ...fab("velvet") }),
      g("b10-n-bot2", "bottom", ["navy"], 4, { subtype: "skirt", fit: "slim", ...fab("silk") }),
      g("b10-n-bot3", "bottom", ["black"], 2, { subtype: "jeans", fit: "slim", ...fab("denim") }),
      g("b10-n-shoe1", "shoes", ["black"], 4, { subtype: "heels" }),
      g("b10-n-shoe2", "shoes", ["tan"], 3, { subtype: "sandals", ...fab("leather") }),
      g("b10-n-shoe3", "shoes", ["black"], 4, { subtype: "boot", ...fab("leather") }),
      g("b10-n-coat1", "outerwear", ["black"], 4, { subtype: "blazer", fit: "tailored", ...fab("wool") }),
      g("b10-n-coat2", "outerwear", ["red"], 3, { subtype: "jacket", fit: "slim", ...fab("leather") }),
      g("b10-n-acc1", "accessory", ["black"], 3, { subtype: "bag", ...fab("leather") }),
      g("b10-n-dress1", "dress", ["pink"], 3, { subtype: "dress", fit: "relaxed", ...fab("chiffon") }),
      g("b10-n-dress2", "dress", ["black"], 4, { subtype: "dress", fit: "tailored", ...fab("velvet") }),
    ],
  },
];

const CASES: Array<{ occasion: Occasion; tempC: number; rain?: boolean; seed: number }> = [
  { occasion: "hiking", tempC: 12, rain: true, seed: 101 },
  { occasion: "sick-day", tempC: 20, seed: 102 },
  { occasion: "casual", tempC: 23, seed: 103 },
  { occasion: "brunch", tempC: 22, seed: 104 },
  { occasion: "coffee", tempC: 8, seed: 105 },
  { occasion: "date-night", tempC: 14, rain: true, seed: 106 },
  { occasion: "work", tempC: 16, rain: true, seed: 107 },
  { occasion: "wedding", tempC: 28, seed: 108 },
  { occasion: "interview", tempC: 16, rain: true, seed: 109 },
  { occasion: "night-out", tempC: 10, rain: true, seed: 110 },
];

const SPARSE: Array<{ name: string; occasion: Occasion; tempC: number; rain?: boolean; wardrobe: Garment[] }> = [
  {
    name: "hiking rain sandals",
    occasion: "hiking",
    tempC: 12,
    rain: true,
    wardrobe: [g("b10-sp-hk-t", "top", ["teal"], 1, { subtype: "t-shirt" }), g("b10-sp-hk-b", "bottom", ["grey"], 2, { subtype: "shorts" }), g("b10-sp-hk-s", "shoes", ["tan"], 2, { subtype: "sandals" })],
  },
  {
    name: "sick-day evening velvet",
    occasion: "sick-day",
    tempC: 20,
    wardrobe: [g("b10-sp-sk-t", "top", ["red"], 3, { subtype: "sweater", fit: "skin-tight", ...fab("velvet") }), g("b10-sp-sk-b", "bottom", ["black"], 4, { subtype: "trousers", fit: "tailored", ...fab("velvet") }), g("b10-sp-sk-s", "shoes", ["black"], 4, { subtype: "heels" })],
  },
  {
    name: "wedding 28 boots",
    occasion: "wedding",
    tempC: 28,
    wardrobe: [g("b10-sp-wd-t", "top", ["white"], 3, { subtype: "blouse", ...fab("silk") }), g("b10-sp-wd-b", "bottom", ["navy"], 4, { subtype: "skirt", fit: "slim", ...fab("silk") }), g("b10-sp-wd-s", "shoes", ["black"], 4, { subtype: "boot", ...fab("leather") })],
  },
  {
    name: "coffee 8 shorts",
    occasion: "coffee",
    tempC: 8,
    wardrobe: [g("b10-sp-cf-t", "top", ["cream"], 3, { subtype: "sweater", ...fab("knit") }), g("b10-sp-cf-b", "bottom", ["green"], 2, { subtype: "shorts" }), g("b10-sp-cf-s", "shoes", ["white"], 2, { subtype: "sneakers", ...fab("canvas") })],
  },
  {
    name: "interview rain sneakers",
    occasion: "interview",
    tempC: 16,
    rain: true,
    wardrobe: [g("b10-sp-iv-t", "top", ["white"], 4, { subtype: "blouse" }), g("b10-sp-iv-b", "bottom", ["black"], 4, { subtype: "trousers" }), g("b10-sp-iv-s", "shoes", ["white"], 2, { subtype: "sneakers", ...fab("canvas") })],
  },
  {
    name: "work rain no coat",
    occasion: "work",
    tempC: 16,
    rain: true,
    wardrobe: [g("b10-sp-wk-t", "top", ["navy"], 3, { subtype: "blouse" }), g("b10-sp-wk-b", "bottom", ["black"], 4, { subtype: "trousers" }), g("b10-sp-wk-s", "shoes", ["black"], 3, { subtype: "loafers", ...fab("leather") })],
  },
  {
    name: "night-out rain sandals",
    occasion: "night-out",
    tempC: 10,
    rain: true,
    wardrobe: [g("b10-sp-no-t", "top", ["black"], 4, { subtype: "blouse", fit: "slim", ...fab("lace") }), g("b10-sp-no-b", "bottom", ["black"], 4, { subtype: "trousers", fit: "tailored", ...fab("velvet") }), g("b10-sp-no-s", "shoes", ["tan"], 3, { subtype: "sandals", ...fab("leather") })],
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
  lines.push("# StyleMe — automated-oracle pack · batch 10");
  lines.push("");
  lines.push("**How to use:** skim each row. Reply with the row numbers you would **not** wear (thumbs-down) + borderlines.");
  lines.push("Every outfit is real `recommend()` output (top 3 per context, deduped) from 4 NEW wardrobes + 10 NEW contexts (hiking-rain, sick-day, casual, brunch, coffee-cold, date-night-rain, work-rain, wedding-hot, interview-rain, night-out-cold-rain) + sparse 3-piece probes — no hand-picking. Pieces show subtype, fabric class, pattern, and fit where non-default.");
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
        userId: `oracle-b10-${arch.name}`,
        wardrobe: arch.wardrobe,
        context: {
          occasion: c.occasion,
          mood: "none",
          weather: { tempC: c.tempC, isRaining: !!c.rain },
          now: Date.UTC(2027, 5, 10 + c.seed),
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
      userId: `oracle-b10-sparse-${sp.name.replace(/\s+/g, "-")}`,
      wardrobe: sp.wardrobe,
      context: {
        occasion: sp.occasion,
        mood: "none",
        weather: { tempC: sp.tempC, isRaining: !!sp.rain },
        now: Date.UTC(2027, 5, 11),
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
