/**
 * T-091 — oracle-weight optimizer.
 *
 * Coordinate descent over the engine's tuning surface (TUNABLES penalties +
 * DEFAULT_WEIGHTS blend) with the oracle verdicts as objective and the hard
 * gates (learning A/B ≥40% drop, uniqueness floors, fuzz shape) as
 * constraints. Deterministic: no RNG in the search order; the sim's own
 * seeds are fixed.
 *
 *   npx vite-node ml/scripts/weight_optimizer.ts
 *
 * Staged fitness: cheap oracle eval first; A/B + mini-uniqueness only on
 * candidates that improve the oracle score. The winner is printed with a
 * per-parameter movement table for the task log.
 */
import { readFileSync } from "node:fs";
import { emptyPreference } from "@styleme/schema";
import type { Garment, Occasion } from "@styleme/schema";
import {
  DEFAULT_WEIGHTS,
  recommend,
  TUNABLES,
  updatePreference,
  updateExploreState,
  outfitSignature,
  mulberry32,
  hashSeed,
  type EngineWeights,
  type SignatureState,
} from "../../packages/engine/src";
import { ARCHETYPES, CASES } from "./oracle_packs.ts";
import { makeWardrobe, makeContext } from "../../packages/engine/tests/helpers.ts";

// ---------------------------------------------------------------------------
// Oracle objective — same descriptor logic as oracle_eval.ts, in-process.
// ---------------------------------------------------------------------------

const VERDICTS: { thumbsDown: number[]; borderline: number[] } = JSON.parse(
  readFileSync("docs/ORACLE_PACKS/verdicts.json", "utf-8"),
);
const RATED = readFileSync("docs/ORACLE_PACKS/batch-01-rated.md", "utf-8");

function ratedDescriptors(): Map<number, string> {
  const out = new Map<number, string>();
  for (const line of RATED.split("\n")) {
    const m = line.match(/^\|\s*(\d+)\s*\|[^|]*\|([^|]*)\|/);
    if (!m) continue;
    const desc = m[2]!
      .split(";")
      .map((s) => s.trim().replace(/^[^\s]+\s+/, "").replace(/\s+/g, " "))
      .sort()
      .join("; ");
    out.set(Number(m[1]), desc);
  }
  return out;
}
const RATED_DESC = ratedDescriptors();

function descriptorOf(ids: string[], byId: Map<string, Garment>): string {
  return ids
    .map((id) => {
      const g = byId.get(id)!;
      // Matches the rated pack's post-swatch format: "black dress·f4" —
      // first color, slot, formality. Multi-color pieces join with " + ".
      const color = g.attrs.colors.map((c) => c).join(" + ");
      return `${color} ${g.attrs.slot}·f${g.attrs.formality}`;
    })
    .sort()
    .join("; ");
}

function oracleClears(): number {
  const seen = new Set<string>();
  const current = new Set<string>();
  for (const arch of ARCHETYPES) {
    const byId = new Map(arch.wardrobe.map((g) => [g.id, g]));
    for (const c of CASES) {
      const res = recommend({
        userId: `opt-${arch.name}`,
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
        const key = descriptorOf(o.garmentIds, byId);
        if (seen.has(key)) continue;
        seen.add(key);
        current.add(key);
      }
    }
  }
  let clears = 0;
  for (const n of VERDICTS.thumbsDown) {
    if (!current.has(RATED_DESC.get(n) ?? "")) clears++;
  }
  return clears;
}

// ---------------------------------------------------------------------------
// Hard gates — A/B drop (learning-ab.test.ts logic) + mini uniqueness.
// ---------------------------------------------------------------------------

const DAY = 86_400_000;
const BASE = Date.UTC(2026, 10, 1, 8);

function abDrop(): number {
  const seeds = [1, 2, 3, 4, 5, 6, 7, 8];
  const rows = seeds.map((seed) => {
    let wardrobe = makeWardrobe({ seed });
    let prefs = emptyPreference();
    let explore: Record<string, SignatureState> = {};
    const cold: string[] = [];
    const warm: string[] = [];
    for (let day = 0; day < 40; day++) {
      const context = makeContext({ now: BASE + day * DAY, occasion: day % 2 === 0 ? "casual" : "office" });
      const res = recommend({ userId: `u${seed}`, wardrobe, context, prefs, exploreState: explore, topK: 3 });
      if (res.outfits.length === 0) break;
      const byId = new Map(wardrobe.map((g) => [g.id, g]));
      const hidden = (o: { garmentIds: string[] }) => {
        let s = 0;
        for (const id of o.garmentIds) {
          const g = byId.get(id);
          if (!g) continue;
          if (g.attrs.colors.includes("rust")) s += 2;
          if (g.attrs.colors.includes("cream")) s += 1;
          if (g.attrs.colors.includes("navy")) s += 0.5;
          if (g.attrs.fit === "relaxed") s += 1;
          s -= Math.abs(g.attrs.formality - 2) * 0.4;
        }
        return s;
      };
      const ranked = [...res.outfits].sort((a, b) => hidden(b) - hidden(a));
      const rng = mulberry32(hashSeed(`pick:${seed}:${day}`) >>> 0);
      const picked = rng() < 0.3 ? ranked[Math.floor(rng() * ranked.length)]! : ranked[0]!;
      (day < 20 ? cold : warm).push(res.outfits[0]!.garmentIds.join("+"));
      prefs = updatePreference(prefs, {
        picked,
        rejected: res.outfits.filter((o) => o !== picked),
        garments: byId,
        occasion: context.occasion,
      });
      const colors = picked.garmentIds.flatMap((id) => byId.get(id)?.attrs.colors ?? []);
      const pickedSig = outfitSignature(
        picked.garmentIds,
        colors,
        picked.garmentIds.some((id) => byId.get(id)?.attrs.slot === "dress"),
      );
      const offeredSigs = res.outfits.map((o) => {
        const c2 = o.garmentIds.flatMap((id) => byId.get(id)?.attrs.colors ?? []);
        return outfitSignature(o.garmentIds, c2, o.garmentIds.some((id) => byId.get(id)?.attrs.slot === "dress"));
      });
      explore = updateExploreState(explore, pickedSig, offeredSigs);
      const t = context.now;
      wardrobe = wardrobe.map((g): Garment => (picked.garmentIds.includes(g.id) ? { ...g, lastWornAt: t } : g));
    }
    const mode = (seq: string[]) => {
      const counts = new Map<string, number>();
      for (const x of seq) counts.set(x, (counts.get(x) ?? 0) + 1);
      return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
    };
    const b = mode(cold);
    return {
      cold: cold.filter((x) => x === b).length / Math.max(1, cold.length),
      warm: warm.filter((x) => x === b).length / Math.max(1, warm.length),
    };
  });
  const cold = rows.reduce((s, r) => s + r.cold, 0) / rows.length;
  const warm = rows.reduce((s, r) => s + r.warm, 0) / rows.length;
  return 1 - warm / cold;
}

function miniUniquenessOk(): boolean {
  // Reduced proxy (300 users × 20 days) — the full property suite runs on
  // the winner. Floors scaled from the invariant's spirit: variety exists.
  const wardrobe = makeWardrobe({ seed: 2026, slotPlan: { top: 6, bottom: 4, dress: 2, shoes: 4, outerwear: 2, accessory: 2 } });
  const probeTop1s = new Set<string>();
  let crashed = false;
  for (let u = 0; u < 300 && !crashed; u++) {
    for (let day = 0; day < 20; day++) {
      try {
        const res = recommend({
          userId: `opt-${u}`,
          wardrobe,
          context: {
            occasion: (["office", "date", "errands", "casual", "party"] as Occasion[])[day % 5]!,
            mood: "none",
            weather: { tempC: 10 + ((day * 3) % 20), isRaining: day % 7 === 0 },
            now: BASE + day * DAY,
          },
          prefs: emptyPreference(),
          topK: 3,
        });
        if (res.outfits[0]) probeTop1s.add(res.outfits[0]!.garmentIds.join("+"));
      } catch {
        crashed = true;
        break;
      }
    }
  }
  return !crashed && probeTop1s.size >= 8;
}

// ---------------------------------------------------------------------------
// Search — coordinate descent over TUNABLES + DEFAULT_WEIGHTS.
// ---------------------------------------------------------------------------

const TUNABLE_STEPS: Record<string, number[]> = {
  heatBody: [0.3, 0.9, 1.2],
  heatShoes: [0.2, 0.6, 0.8],
  gymBody: [0.3, 0.9, 1.2],
  gymAccessory: [0.2, 0.6, 0.8],
  gymShoes: [0.2, 0.6, 0.8],
  autumnDamp: [0.15, 0.45, 0.6],
  warmClash: [0.15, 0.45, 0.6],
  warmStack: [0.05, 0.15, 0.2],
  accentPop: [0.05, 0.15, 0.2],
  tonalLayering: [0.05, 0.15, 0.2],
  twistBonus: [0.05, 0.15, 0.2],
};
const WEIGHT_STEPS: Record<keyof EngineWeights, number[]> = {
  color: [0.75, 1.25, 1.5],
  formality: [0.9, 1.4, 1.6],
  silhouette: [0.6, 1.0, 1.2],
  pattern: [0.45, 0.9, 1.0],
  weather: [0.7, 1.2, 1.4],
  rotation: [0.5, 1.0, 1.2],
  preference: [0.6, 1.1, 1.3],
  occasion: [0.75, 1.25, 1.5],
};

interface Candidate { label: string; apply: () => void; restore: () => void }

const baselineClears = oracleClears();
const baselineAB = abDrop();
console.log(`baseline: oracle=${baselineClears}/16, A/B drop=${(baselineAB * 100).toFixed(1)}%`);
if (baselineAB < 0.4) {
  console.error("BASELINE GATE FAIL — aborting search, the harness itself must stay green.");
  process.exit(1);
}

let bestClears = baselineClears;
const bestTunables = { ...TUNABLES };
const bestWeights: EngineWeights = { ...DEFAULT_WEIGHTS };
const accepted: Array<{ label: string; from: number; to: number; clears: number; ab: number }> = [];

const candidates: Candidate[] = [];
for (const [key, steps] of Object.entries(TUNABLE_STEPS)) {
  for (const v of steps) {
    const k = key as keyof typeof TUNABLES;
    const orig = TUNABLES[k] as number;
    if (Math.abs(v - orig) < 1e-9) continue;
    candidates.push({
      label: `TUNABLES.${key}: ${orig} → ${v}`,
      apply: () => {
        (TUNABLES[k] as number) = v;
      },
      restore: () => {
        (TUNABLES[k] as number) = orig;
      },
    });
  }
}
for (const [key, steps] of Object.entries(WEIGHT_STEPS) as [keyof EngineWeights, number[]][]) {
  for (const v of steps) {
    const orig = DEFAULT_WEIGHTS[key];
    candidates.push({
      label: `WEIGHTS.${key}: ${orig} → ${v}`,
      apply: () => {
        DEFAULT_WEIGHTS[key] = v;
      },
      restore: () => {
        DEFAULT_WEIGHTS[key] = orig;
      },
    });
  }
}

console.log(`searching ${candidates.length} candidates…`);
for (const c of candidates) {
  c.apply();
  const clears = oracleClears();
  if (clears > bestClears) {
    const ab = abDrop();
    const uniqOk = miniUniquenessOk();
    if (ab >= 0.4 && uniqOk) {
      const from = parseFloat(c.label.split("→")[0]!.split(": ")[1]!);
      accepted.push({ label: c.label, from, to: clears ? parseFloat(c.label.split("→ ")[1]!) : 0, clears, ab });
      bestClears = clears;
      Object.assign(bestTunables, TUNABLES);
      Object.assign(bestWeights, DEFAULT_WEIGHTS);
      console.log(`  ACCEPT ${c.label} → oracle=${clears}/16, A/B=${(ab * 100).toFixed(1)}%`);
    } else {
      console.log(`  reject ${c.label} — oracle=${clears} but A/B=${(ab * 100).toFixed(1)}% uniq=${uniqOk}`);
    }
  }
  c.restore();
  Object.assign(TUNABLES, bestTunables);
  Object.assign(DEFAULT_WEIGHTS, bestWeights);
}

console.log(`\nbest oracle: ${bestClears}/16 (baseline ${baselineClears}/16)`);
console.log("final A/B on winner:", `${(abDrop() * 100).toFixed(1)}%`, "mini-uniqueness:", miniUniquenessOk() ? "ok" : "FAIL");
console.log("\naccepted movements (rationale input):");
for (const a of accepted) console.log(`  ${a.label}  [oracle ${a.clears}/16, A/B ${(a.ab * 100).toFixed(1)}%]`);
console.log("\nbestTunables:", JSON.stringify(bestTunables, null, 1));
console.log("bestWeights:", JSON.stringify(bestWeights, null, 1));
