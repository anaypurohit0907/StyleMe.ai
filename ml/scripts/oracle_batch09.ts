/**
 * batch-09 — automated-oracle fresh-exploration pack (Anay rotation: 2 fresh + 1 regression).
 *
 * Fresh archetypes + NEW occasion×temp×rain contexts (office-rain, work-from-home, casual-friday-rain, date, party, concert-rain, errands-rain, yoga, run-rain, day-out) + new dimensions
 * (pattern, fit, season, formality extremes) exercising the shipped stack:
 * Nightowl default, T-162 subtype v2, T-107/T-188 fabric weighting, T-265 ΔE
 * contrast, T-229 wave rules (heat/cold fabrics, gym, clash gate, navy+black,
 * indoor hats), T-246 sneaker gate, T-167 sandal cold fix.
 *
 * Judge-facing output omits engine score + reasons (blind judging); fallback
 * rows are marked `· least-bad` (F-B2 rubric).
 *
 *   npx vite-node ml/scripts/oracle_batch09.ts
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { emptyPreference } from "@styleme/schema";
import type { Garment, GarmentAttrs, Occasion, Slot } from "@styleme/schema";
import { recommend } from "../../packages/engine/src";

const OUT = process.env.ORACLE_OUT ?? "docs/ORACLE_PACKS/batch-09.md";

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
    name: "Soft Power",
    blurb: "Polished neutral + jewel-tone office/date wardrobe — blazers, silk blouses, tailored bottoms, heels/loafers/boots.",
    wardrobe: [
      g("b9-s-top1", "top", ["white"], 4, { subtype: "blouse", fit: "tailored", ...fab("silk") }),
      g("b9-s-top2", "top", ["navy"], 3, { subtype: "blouse", fit: "regular", ...fab("cotton") }),
      g("b9-s-top3", "top", ["black"], 4, { subtype: "blouse", fit: "slim", ...fab("lace") }),
      g("b9-s-bot1", "bottom", ["black"], 4, { subtype: "trousers", fit: "tailored", ...fab("wool") }),
      g("b9-s-bot2", "bottom", ["navy"], 4, { subtype: "skirt", fit: "slim", ...fab("wool") }),
      g("b9-s-bot3", "bottom", ["grey"], 3, { subtype: "trousers", fit: "wide-leg", ...fab("wool") }),
      g("b9-s-shoe1", "shoes", ["black"], 4, { subtype: "heels" }),
      g("b9-s-shoe2", "shoes", ["black"], 3, { subtype: "loafers", ...fab("leather") }),
      g("b9-s-shoe3", "shoes", ["black"], 4, { subtype: "boot", ...fab("leather") }),
      g("b9-s-coat1", "outerwear", ["navy"], 4, { subtype: "blazer", fit: "tailored", ...fab("wool") }),
      g("b9-s-coat2", "outerwear", ["black"], 3, { subtype: "jacket", fit: "slim", ...fab("leather") }),
      g("b9-s-acc1", "accessory", ["brown"], 3, { subtype: "belt", ...fab("leather") }),
      g("b9-s-acc2", "accessory", ["black"], 3, { subtype: "bag", ...fab("leather") }),
      g("b9-s-dress1", "dress", ["red"], 4, { subtype: "dress", fit: "slim", ...fab("velvet") }),
    ],
  },
  {
    name: "Street Utility",
    blurb: "Errands/day-out/concert street layers — denim/leather jackets, tees, jeans/joggers, sneakers/boots, bag/hat.",
    wardrobe: [
      g("b9-u-top1", "top", ["white"], 2, { subtype: "t-shirt", pattern: "graphic", fit: "oversized", ...fab("cotton") }),
      g("b9-u-top2", "top", ["grey"], 2, { subtype: "sweater", fit: "relaxed", ...fab("knit") }),
      g("b9-u-top3", "top", ["black"], 2, { subtype: "t-shirt", fit: "slim", ...fab("cotton") }),
      g("b9-u-bot1", "bottom", ["blue"], 2, { subtype: "jeans", fit: "baggy", ...fab("denim") }),
      g("b9-u-bot2", "bottom", ["black"], 2, { subtype: "joggers", fit: "relaxed", ...fab("cotton") }),
      g("b9-u-bot3", "bottom", ["green"], 2, { subtype: "shorts", fit: "regular", ...fab("cotton") }),
      g("b9-u-shoe1", "shoes", ["white"], 2, { subtype: "sneakers", ...fab("leather") }),
      g("b9-u-shoe2", "shoes", ["black"], 3, { subtype: "boot", ...fab("leather") }),
      g("b9-u-shoe3", "shoes", ["black"], 2, { subtype: "sneakers", ...fab("canvas") }),
      g("b9-u-coat1", "outerwear", ["blue"], 2, { subtype: "jacket", fit: "relaxed", ...fab("denim") }),
      g("b9-u-coat2", "outerwear", ["black"], 3, { subtype: "jacket", fit: "boxy", ...fab("leather") }),
      g("b9-u-acc1", "accessory", ["black"], 2, { subtype: "hat", ...fab("cotton") }),
      g("b9-u-acc2", "accessory", ["black"], 2, { subtype: "bag", ...fab("canvas") }),
    ],
  },
  {
    name: "Trail & Rain",
    blurb: "Run/yoga/hiking + rain commuter — active layers, shorts/leggings, running shoes/boots, rain-ready jackets.",
    wardrobe: [
      g("b9-t-top1", "top", ["teal"], 1, { subtype: "t-shirt", fit: "regular", ...fab("cotton") }),
      g("b9-t-top2", "top", ["black"], 2, { subtype: "sweater", fit: "slim", ...fab("knit") }),
      g("b9-t-top3", "top", ["cream"], 2, { subtype: "blouse", fit: "relaxed", ...fab("linen") }),
      g("b9-t-bot1", "bottom", ["black"], 1, { subtype: "leggings", fit: "skin-tight", ...fab("knit") }),
      g("b9-t-bot2", "bottom", ["grey"], 2, { subtype: "shorts", fit: "regular", ...fab("cotton") }),
      g("b9-t-bot3", "bottom", ["blue"], 2, { subtype: "jeans", fit: "relaxed", ...fab("denim") }),
      g("b9-t-shoe1", "shoes", ["white"], 1, { subtype: "running shoes", ...fab("canvas") }),
      g("b9-t-shoe2", "shoes", ["brown"], 3, { subtype: "boot", ...fab("leather") }),
      g("b9-t-shoe3", "shoes", ["black"], 2, { subtype: "sneakers", ...fab("leather") }),
      g("b9-t-coat1", "outerwear", ["black"], 2, { subtype: "jacket", fit: "relaxed", ...fab("cotton") }),
      g("b9-t-coat2", "outerwear", ["teal"], 2, { subtype: "jacket", fit: "boxy", ...fab("cotton") }),
      g("b9-t-acc1", "accessory", ["black"], 1, { subtype: "hat", ...fab("cotton") }),
      g("b9-t-acc2", "accessory", ["grey"], 2, { subtype: "scarf", ...fab("knit") }),
    ],
  },
  {
    name: "Date Night Luxe",
    blurb: "Evening date/party wardrobe — velvet/silk/lace dresses and tops, heels/sandals/boots, blazers and bags.",
    wardrobe: [
      g("b9-d-top1", "top", ["black"], 4, { subtype: "blouse", fit: "slim", ...fab("lace") }),
      g("b9-d-top2", "top", ["red"], 3, { subtype: "sweater", fit: "skin-tight", ...fab("velvet") }),
      g("b9-d-top3", "top", ["purple"], 4, { subtype: "blouse", fit: "tailored", pattern: "floral", ...fab("silk") }),
      g("b9-d-bot1", "bottom", ["black"], 4, { subtype: "trousers", fit: "tailored", ...fab("velvet") }),
      g("b9-d-bot2", "bottom", ["navy"], 4, { subtype: "skirt", fit: "slim", ...fab("silk") }),
      g("b9-d-shoe1", "shoes", ["black"], 4, { subtype: "heels" }),
      g("b9-d-shoe2", "shoes", ["tan"], 3, { subtype: "sandals", ...fab("leather") }),
      g("b9-d-shoe3", "shoes", ["black"], 4, { subtype: "boot", ...fab("leather") }),
      g("b9-d-coat1", "outerwear", ["black"], 4, { subtype: "blazer", fit: "tailored", ...fab("wool") }),
      g("b9-d-coat2", "outerwear", ["red"], 3, { subtype: "jacket", fit: "slim", ...fab("leather") }),
      g("b9-d-acc1", "accessory", ["black"], 3, { subtype: "bag", ...fab("leather") }),
      g("b9-d-dress1", "dress", ["pink"], 3, { subtype: "dress", fit: "relaxed", ...fab("chiffon") }),
      g("b9-d-dress2", "dress", ["black"], 4, { subtype: "dress", fit: "tailored", ...fab("velvet") }),
    ],
  },
];

const CASES: Array<{ occasion: Occasion; tempC: number; rain?: boolean; seed: number }> = [
  { occasion: "office", tempC: 26, rain: true, seed: 91 },
  { occasion: "work-from-home", tempC: 21, seed: 92 },
  { occasion: "casual-friday", tempC: 18, rain: true, seed: 93 },
  { occasion: "date", tempC: 24, seed: 94 },
  { occasion: "party", tempC: 30, seed: 95 },
  { occasion: "concert", tempC: 19, rain: true, seed: 96 },
  { occasion: "errands", tempC: 18, rain: true, seed: 97 },
  { occasion: "yoga", tempC: 21, seed: 98 },
  { occasion: "run", tempC: 8, rain: true, seed: 99 },
  { occasion: "day-out", tempC: 22, seed: 100 },
];

const SPARSE: Array<{ name: string; occasion: Occasion; tempC: number; rain?: boolean; wardrobe: Garment[] }> = [
  {
    name: "office rain sandals",
    occasion: "office",
    tempC: 26,
    rain: true,
    wardrobe: [g("b9-sp-of-t", "top", ["white"], 4, { subtype: "blouse" }), g("b9-sp-of-b", "bottom", ["black"], 4, { subtype: "trousers" }), g("b9-sp-of-s", "shoes", ["tan"], 2, { subtype: "sandals" })],
  },
  {
    name: "wfh boots",
    occasion: "work-from-home",
    tempC: 21,
    wardrobe: [g("b9-sp-wf-t", "top", ["cream"], 3, { subtype: "sweater" }), g("b9-sp-wf-b", "bottom", ["blue"], 2, { subtype: "jeans" }), g("b9-sp-wf-s", "shoes", ["black"], 4, { subtype: "boot" })],
  },
  {
    name: "yoga formal",
    occasion: "yoga",
    tempC: 21,
    wardrobe: [g("b9-sp-yg-t", "top", ["white"], 4, { subtype: "blouse" }), g("b9-sp-yg-b", "bottom", ["grey"], 3, { subtype: "trousers" }), g("b9-sp-yg-s", "shoes", ["black"], 4, { subtype: "boot" })],
  },
  {
    name: "run rain light",
    occasion: "run",
    tempC: 8,
    rain: true,
    wardrobe: [g("b9-sp-rn-t", "top", ["teal"], 1, { subtype: "t-shirt" }), g("b9-sp-rn-b", "bottom", ["grey"], 2, { subtype: "shorts" }), g("b9-sp-rn-s", "shoes", ["white"], 1, { subtype: "running shoes" })],
  },
  {
    name: "party 30 shorts",
    occasion: "party",
    tempC: 30,
    wardrobe: [g("b9-sp-pt-t", "top", ["black"], 3, { subtype: "blouse" }), g("b9-sp-pt-b", "bottom", ["black"], 2, { subtype: "shorts" }), g("b9-sp-pt-s", "shoes", ["black"], 4, { subtype: "heels" })],
  },
  {
    name: "date sneakers",
    occasion: "date",
    tempC: 24,
    wardrobe: [g("b9-sp-dt-t", "top", ["white"], 4, { subtype: "blouse" }), g("b9-sp-dt-b", "bottom", ["black"], 4, { subtype: "trousers" }), g("b9-sp-dt-s", "shoes", ["white"], 2, { subtype: "sneakers" })],
  },
  {
    name: "concert pink+green",
    occasion: "concert",
    tempC: 19,
    rain: true,
    wardrobe: [g("b9-sp-cc-t", "top", ["pink"], 2, { subtype: "t-shirt" }), g("b9-sp-cc-b", "bottom", ["green"], 2, { subtype: "shorts" }), g("b9-sp-cc-s", "shoes", ["white"], 2, { subtype: "sneakers" })],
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
  lines.push("# StyleMe — automated-oracle pack · batch 09");
  lines.push("");
  lines.push("**How to use:** skim each row. Reply with the row numbers you would **not** wear (thumbs-down) + borderlines.");
  lines.push("Every outfit is real `recommend()` output (top 3 per context, deduped) from 4 NEW wardrobes + 10 NEW contexts (office-rain, work-from-home, casual-friday-rain, date, party, concert-rain, errands-rain, yoga, run-rain, day-out) + sparse 3-piece probes — no hand-picking. Pieces show subtype, fabric class, pattern, and fit where non-default.");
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
        userId: `oracle-b9-${arch.name}`,
        wardrobe: arch.wardrobe,
        context: {
          occasion: c.occasion,
          mood: "none",
          weather: { tempC: c.tempC, isRaining: !!c.rain },
          now: Date.UTC(2027, 4, 10 + c.seed),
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
      userId: `oracle-b9-sparse-${sp.name.replace(/\s+/g, "-")}`,
      wardrobe: sp.wardrobe,
      context: {
        occasion: sp.occasion,
        mood: "none",
        weather: { tempC: sp.tempC, isRaining: !!sp.rain },
        now: Date.UTC(2027, 4, 11),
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
