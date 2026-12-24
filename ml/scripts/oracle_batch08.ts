/**
 * batch-08 — automated-oracle fresh-exploration pack (Anay rotation: 2 fresh + 1 regression).
 *
 * Fresh archetypes + NEW occasion×temp×rain contexts (presentation, client-meeting, coffee, night-out, club, beach, pool, gym, airport, photoshoot) + new dimensions
 * (pattern, fit, season, formality extremes) exercising the shipped stack:
 * Nightowl default, T-162 subtype v2, T-107/T-188 fabric weighting, T-265 ΔE
 * contrast, T-229 wave rules (heat/cold fabrics, gym, clash gate, navy+black,
 * indoor hats), T-246 sneaker gate, T-167 sandal cold fix.
 *
 * Judge-facing output omits engine score + reasons (blind judging); fallback
 * rows are marked `· least-bad` (F-B2 rubric).
 *
 *   npx vite-node ml/scripts/oracle_batch08.ts
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { emptyPreference } from "@styleme/schema";
import type { Garment, GarmentAttrs, Occasion, Slot } from "@styleme/schema";
import { recommend } from "../../packages/engine/src";

const OUT = "docs/ORACLE_PACKS/batch-08.md";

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
    name: "Workwear Capsule",
    blurb: "Tailored office capsule — blazers, trousers, silk/cotton blouses, wool skirts, heels/loafers/boots for presentation + client-meeting contexts.",
    wardrobe: [
      g("b8-w-top1", "top", ["white"], 4, { subtype: "blouse", fit: "tailored", ...fab("silk") }),
      g("b8-w-top2", "top", ["navy"], 3, { subtype: "blouse", fit: "regular", ...fab("cotton") }),
      g("b8-w-top3", "top", ["cream"], 3, { subtype: "sweater", fit: "slim", ...fab("knit") }),
      g("b8-w-bot1", "bottom", ["black"], 4, { subtype: "trousers", fit: "tailored", ...fab("wool") }),
      g("b8-w-bot2", "bottom", ["grey"], 3, { subtype: "trousers", fit: "wide-leg", ...fab("wool") }),
      g("b8-w-bot3", "bottom", ["navy"], 4, { subtype: "skirt", fit: "slim", ...fab("wool") }),
      g("b8-w-shoe1", "shoes", ["black"], 4, { subtype: "heels" }),
      g("b8-w-shoe2", "shoes", ["black"], 3, { subtype: "loafers", ...fab("leather") }),
      g("b8-w-shoe3", "shoes", ["black"], 4, { subtype: "boot", ...fab("leather") }),
      g("b8-w-coat1", "outerwear", ["navy"], 4, { subtype: "blazer", fit: "tailored", ...fab("wool") }),
      g("b8-w-coat2", "outerwear", ["grey"], 3, { subtype: "coat", fit: "tailored", ...fab("wool") }),
      g("b8-w-acc1", "accessory", ["brown"], 3, { subtype: "belt", ...fab("leather") }),
      g("b8-w-acc2", "accessory", ["black"], 3, { subtype: "bag", ...fab("leather") }),
    ],
  },
  {
    name: "Pastel Spring",
    blurb: "Pastel color story — pink/cream/blue/green/yellow with floral/striped patterns, chiffon/silk/linen/knit, light layers for coffee + photoshoot.",
    wardrobe: [
      g("b8-p-top1", "top", ["pink"], 3, { subtype: "blouse", pattern: "floral", fit: "relaxed", ...fab("chiffon") }),
      g("b8-p-top2", "top", ["cream"], 3, { subtype: "sweater", pattern: "striped", fit: "relaxed", ...fab("knit") }),
      g("b8-p-top3", "top", ["blue"], 2, { subtype: "t-shirt", fit: "regular", ...fab("cotton") }),
      g("b8-p-bot1", "bottom", ["cream"], 3, { subtype: "skirt", fit: "relaxed", ...fab("linen") }),
      g("b8-p-bot2", "bottom", ["blue"], 3, { subtype: "trousers", fit: "wide-leg", ...fab("linen") }),
      g("b8-p-bot3", "bottom", ["green"], 2, { subtype: "shorts", fit: "regular", ...fab("cotton") }),
      g("b8-p-shoe1", "shoes", ["tan"], 3, { subtype: "sandals", ...fab("leather") }),
      g("b8-p-shoe2", "shoes", ["white"], 2, { subtype: "sneakers", ...fab("canvas") }),
      g("b8-p-shoe3", "shoes", ["white"], 4, { subtype: "heels" }),
      g("b8-p-coat1", "outerwear", ["cream"], 3, { subtype: "jacket", fit: "relaxed", ...fab("cotton") }),
      g("b8-p-acc1", "accessory", ["yellow"], 2, { subtype: "bag", ...fab("leather") }),
      g("b8-p-dress1", "dress", ["pink"], 3, { subtype: "dress", pattern: "floral", fit: "relaxed", ...fab("chiffon") }),
      g("b8-p-dress2", "dress", ["blue"], 3, { subtype: "dress", fit: "relaxed", ...fab("linen") }),
    ],
  },
  {
    name: "Active Day",
    blurb: "Athleisure + gym/airport/coffee — leggings/joggers/tees, running shoes/sneakers, layers and a cap; checks gym + travel-rain rules.",
    wardrobe: [
      g("b8-a-top1", "top", ["black"], 1, { subtype: "t-shirt", fit: "regular", ...fab("cotton") }),
      g("b8-a-top2", "top", ["grey"], 2, { subtype: "sweater", fit: "relaxed", ...fab("knit") }),
      g("b8-a-top3", "top", ["teal"], 2, { subtype: "t-shirt", fit: "slim", ...fab("cotton") }),
      g("b8-a-bot1", "bottom", ["black"], 1, { subtype: "leggings", fit: "skin-tight", ...fab("knit") }),
      g("b8-a-bot2", "bottom", ["grey"], 2, { subtype: "joggers", fit: "relaxed", ...fab("cotton") }),
      g("b8-a-bot3", "bottom", ["black"], 2, { subtype: "shorts", fit: "regular", ...fab("cotton") }),
      g("b8-a-shoe1", "shoes", ["white"], 1, { subtype: "running shoes", ...fab("canvas") }),
      g("b8-a-shoe2", "shoes", ["black"], 2, { subtype: "sneakers", ...fab("leather") }),
      g("b8-a-shoe3", "shoes", ["black"], 2, { subtype: "sandals", ...fab("leather") }),
      g("b8-a-coat1", "outerwear", ["black"], 2, { subtype: "jacket", fit: "relaxed", ...fab("cotton") }),
      g("b8-a-coat2", "outerwear", ["teal"], 2, { subtype: "jacket", fit: "boxy", ...fab("cotton") }),
      g("b8-a-acc1", "accessory", ["black"], 1, { subtype: "hat", ...fab("cotton") }),
      g("b8-a-acc2", "accessory", ["grey"], 2, { subtype: "bag", ...fab("canvas") }),
    ],
  },
  {
    name: "Coastal Getaway",
    blurb: "Beach/pool/airport light wardrobe — linen/cotton/chiffon, shorts/skirts/dresses, sandals/sneakers, sun hat; checks heat, rain-travel, beach/pool rules.",
    wardrobe: [
      g("b8-c-top1", "top", ["white"], 2, { subtype: "blouse", fit: "relaxed", ...fab("linen") }),
      g("b8-c-top2", "top", ["teal"], 2, { subtype: "t-shirt", fit: "regular", ...fab("cotton") }),
      g("b8-c-top3", "top", ["cream"], 3, { subtype: "sweater", fit: "relaxed", ...fab("knit") }),
      g("b8-c-bot1", "bottom", ["cream"], 2, { subtype: "shorts", fit: "regular", ...fab("linen") }),
      g("b8-c-bot2", "bottom", ["blue"], 3, { subtype: "trousers", fit: "wide-leg", ...fab("linen") }),
      g("b8-c-bot3", "bottom", ["pink"], 2, { subtype: "skirt", fit: "relaxed", ...fab("cotton") }),
      g("b8-c-shoe1", "shoes", ["tan"], 2, { subtype: "sandals", ...fab("leather") }),
      g("b8-c-shoe2", "shoes", ["white"], 2, { subtype: "sneakers", ...fab("canvas") }),
      g("b8-c-shoe3", "shoes", ["brown"], 3, { subtype: "boot", ...fab("leather") }),
      g("b8-c-coat1", "outerwear", ["blue"], 2, { subtype: "jacket", fit: "relaxed", ...fab("denim") }),
      g("b8-c-acc1", "accessory", ["cream"], 2, { subtype: "hat", ...fab("cotton") }),
      g("b8-c-acc2", "accessory", ["tan"], 2, { subtype: "bag", ...fab("canvas") }),
      g("b8-c-dress1", "dress", ["white"], 2, { subtype: "dress", fit: "relaxed", ...fab("linen") }),
      g("b8-c-dress2", "dress", ["teal"], 3, { subtype: "dress", fit: "relaxed", ...fab("chiffon") }),
    ],
  },
];

const CASES: Array<{ occasion: Occasion; tempC: number; rain?: boolean; seed: number }> = [
  { occasion: "presentation", tempC: 22, seed: 81 },
  { occasion: "client-meeting", tempC: 18, seed: 82 },
  { occasion: "coffee", tempC: 15, rain: true, seed: 83 },
  { occasion: "night-out", tempC: 19, seed: 84 },
  { occasion: "club", tempC: 20, seed: 85 },
  { occasion: "beach", tempC: 26, seed: 86 },
  { occasion: "pool", tempC: 28, seed: 87 },
  { occasion: "gym", tempC: 22, seed: 88 },
  { occasion: "airport", tempC: 16, rain: true, seed: 89 },
  { occasion: "photoshoot", tempC: 21, seed: 90 },
];

const SPARSE: Array<{ name: string; occasion: Occasion; tempC: number; rain?: boolean; wardrobe: Garment[] }> = [
  {
    name: "presentation sneakers",
    occasion: "presentation",
    tempC: 22,
    wardrobe: [g("b8-sp-pr-t", "top", ["white"], 4, { subtype: "blouse" }), g("b8-sp-pr-b", "bottom", ["black"], 4, { subtype: "trousers" }), g("b8-sp-pr-s", "shoes", ["white"], 2, { subtype: "sneakers" })],
  },
  {
    name: "coffee rain sandals",
    occasion: "coffee",
    tempC: 15,
    rain: true,
    wardrobe: [g("b8-sp-cf-t", "top", ["cream"], 3, { subtype: "sweater" }), g("b8-sp-cf-b", "bottom", ["blue"], 2, { subtype: "jeans" }), g("b8-sp-cf-s", "shoes", ["tan"], 2, { subtype: "sandals" })],
  },
  {
    name: "beach boots",
    occasion: "beach",
    tempC: 26,
    wardrobe: [g("b8-sp-bc-t", "top", ["white"], 2, { subtype: "t-shirt" }), g("b8-sp-bc-b", "bottom", ["cream"], 2, { subtype: "shorts" }), g("b8-sp-bc-s", "shoes", ["brown"], 3, { subtype: "boot" })],
  },
  {
    name: "pool formal sweater",
    occasion: "pool",
    tempC: 28,
    wardrobe: [g("b8-sp-pl-t", "top", ["cream"], 3, { subtype: "sweater" }), g("b8-sp-pl-b", "bottom", ["black"], 3, { subtype: "trousers" }), g("b8-sp-pl-s", "shoes", ["black"], 3, { subtype: "boot" })],
  },
  {
    name: "gym formal pieces",
    occasion: "gym",
    tempC: 22,
    wardrobe: [g("b8-sp-gm-t", "top", ["white"], 4, { subtype: "blouse" }), g("b8-sp-gm-b", "bottom", ["grey"], 3, { subtype: "trousers" }), g("b8-sp-gm-s", "shoes", ["white"], 2, { subtype: "sneakers" })],
  },
  {
    name: "airport rain light layers",
    occasion: "airport",
    tempC: 16,
    rain: true,
    wardrobe: [g("b8-sp-ap-t", "top", ["pink"], 2, { subtype: "t-shirt" }), g("b8-sp-ap-b", "bottom", ["cream"], 2, { subtype: "shorts" }), g("b8-sp-ap-s", "shoes", ["white"], 2, { subtype: "sneakers" })],
  },
  {
    name: "photoshoot pink+green",
    occasion: "photoshoot",
    tempC: 21,
    wardrobe: [g("b8-sp-ph-t", "top", ["pink"], 3, { subtype: "blouse" }), g("b8-sp-ph-b", "bottom", ["green"], 3, { subtype: "skirt" }), g("b8-sp-ph-s", "shoes", ["white"], 2, { subtype: "sneakers" })],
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
  lines.push("# StyleMe — automated-oracle pack · batch 08");
  lines.push("");
  lines.push("**How to use:** skim each row. Reply with the row numbers you would **not** wear (thumbs-down) + borderlines.");
  lines.push("Every outfit is real `recommend()` output (top 3 per context, deduped) from 4 NEW wardrobes + 10 NEW contexts (presentation, client-meeting, coffee-rain, night-out, club, beach, pool, gym, airport-rain, photoshoot) + sparse 3-piece probes — no hand-picking. Pieces show subtype, fabric class, pattern, and fit where non-default.");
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
        userId: `oracle-b8-${arch.name}`,
        wardrobe: arch.wardrobe,
        context: {
          occasion: c.occasion,
          mood: "none",
          weather: { tempC: c.tempC, isRaining: !!c.rain },
          now: Date.UTC(2027, 3, 10 + c.seed),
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
      userId: `oracle-b8-sparse-${sp.name.replace(/\s+/g, "-")}`,
      wardrobe: sp.wardrobe,
      context: {
        occasion: sp.occasion,
        mood: "none",
        weather: { tempC: sp.tempC, isRaining: !!sp.rain },
        now: Date.UTC(2027, 3, 11),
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
