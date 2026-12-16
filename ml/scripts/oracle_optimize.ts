/**
 * T-091 — oracle-weight optimizer: deterministic coordinate-descent search
 * over the engine's 8 top-level rule weights (EngineWeights), scored by
 * Anay's batch-01 thumbs-down verdicts, with in-harness generalization
 * proxies. The hard merge gates (learning A/B ≥ 40%, uniqueness property,
 * adversarial fuzz) run on the proposed weight change at review time — they
 * are constraints, not part of this search.
 *
 * Objective (minimize): 2 × still-flagged thumbs-downs + 1 × still-present
 * borderlines. Ties prefer higher pack diversity (distinct outfit sets in
 * the regenerated pack) so the search can't "clear" rows by collapsing
 * variety — a degenerate solution guard, not a replacement for the gates.
 *
 * Search: coordinate descent over the 8 weights, fixed multiplier grid,
 * fixed weight order, max 3 sweeps — fully deterministic and re-runnable.
 * Weight changes are generalized levers (whole-rule scaling), never
 * per-row hacks: the anti-overfit guard is batch-02 (T-093 ensemble) plus
 * the hard gates on application.
 *
 *   npx vite-node ml/scripts/oracle_optimize.ts
 */
import { readFileSync } from "node:fs";
import { emptyPreference } from "@styleme/schema";
import { recommend, DEFAULT_WEIGHTS } from "../../packages/engine/src";
import type { EngineWeights } from "../../packages/engine/src";
import { ARCHETYPES, CASES } from "./oracle_packs";

const RATED = "docs/ORACLE_PACKS/batch-01-rated.md";
const VERDICTS = "docs/ORACLE_PACKS/verdicts.json";

// Mirrors oracle_eval.ts row parsing (kept local so both mains stay inert).
interface Row { n: number; context: string; descriptor: string }
function parseRows(path: string): Map<number, Row> {
  const out = new Map<number, Row>();
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const m = line.match(/^\|\s*(\d+)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|/);
    if (!m) continue;
    const n = Number(m[1]);
    const descriptor = m[3]!
      .split(";")
      .map((s) => s.trim().replace(/^[^\s]+\s+/, "").replace(/\s+/g, " "))
      .sort()
      .join("; ");
    out.set(n, { n, context: m[2]!.trim(), descriptor });
  }
  return out;
}

interface Verdicts { thumbsDown: number[]; borderline: number[] }

/** Generate the current pack's outfit descriptors + diversity for a weight set. */
function evaluate(weights: EngineWeights) {
  const descriptors = new Set<string>();
  const distinctSets = new Set<string>();
  let outfitCount = 0;
  for (const arch of ARCHETYPES) {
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
        weights,
      });
      for (const o of res.outfits) {
        outfitCount++;
        distinctSets.add(`${arch.name}:${[...o.garmentIds].sort().join("+")}`);
        // Mirrors oracle_packs.ts piece text + oracle_eval.ts parsing exactly:
        // "⬛ black top·f2" → strip swatch → "black top·f2"; pieces sorted, "; "-joined.
        const d = o.garmentIds
          .map((id) => {
            const x = arch.wardrobe.find((g) => g.id === id)!;
            return `${x.attrs.colors.join(" + ")} ${x.attrs.slot}·f${x.attrs.formality}`;
          })
          .sort()
          .join("; ");
        descriptors.add(d);
      }
    }
  }
  return { descriptors, outfitCount, diversity: distinctSets.size };
}

function objective(weights: EngineWeights, rated: Map<number, Row>, verdicts: Verdicts) {
  const { descriptors, outfitCount, diversity } = evaluate(weights);
  const still = (nums: number[]) =>
    nums.filter((n) => {
      const r = rated.get(n);
      return r && descriptors.has(r.descriptor);
    });
  const stillDown = still(verdicts.thumbsDown);
  const stillBorder = still(verdicts.borderline);
  // Minimize; diversity is the tiebreak (higher is better, scaled small).
  const loss = stillDown.length * 2 + stillBorder.length;
  return { loss, stillDown, stillBorder, outfitCount, diversity };
}

function main() {
  const rated = parseRows(RATED);
  const verdicts = JSON.parse(readFileSync(VERDICTS, "utf8")) as Verdicts;
  const base = objective(DEFAULT_WEIGHTS, rated, verdicts);
  console.log(
    `baseline: loss=${base.loss} stillDown=${base.stillDown.length} stillBorder=${base.stillBorder.length} outfits=${base.outfitCount} diversity=${base.diversity}`,
  );

  const KEYS = Object.keys(DEFAULT_WEIGHTS) as Array<keyof EngineWeights>;
  // Coarse-to-fine multipliers, fixed order — deterministic.
  const GRIDS = [
    [0.5, 0.7, 0.85, 1, 1.15, 1.3, 1.5, 2.0],
    [0.9, 1, 1.1],
  ];
  const MAX_SWEEPS = 3;
  let current = { ...DEFAULT_WEIGHTS };
  let cur = objective(current, rated, verdicts);
  let evals = 1;
  const changes: Array<{ key: keyof EngineWeights; from: number; to: number; effect: string }> = [];

  for (let sweep = 0; sweep < MAX_SWEEPS; sweep++) {
    let improved = false;
    for (const key of KEYS) {
      for (const grid of GRIDS) {
        for (const m of grid) {
          const candidate = { ...current, [key]: DEFAULT_WEIGHTS[key] * m } as EngineWeights;
          if (candidate[key] === current[key]) continue;
          const res = objective(candidate, rated, verdicts);
          evals++;
          const better =
            res.loss < cur.loss ||
            (res.loss === cur.loss && res.diversity > cur.diversity && res.outfitCount >= base.outfitCount * 0.9);
          if (better) {
            changes.push({
              key,
              from: current[key],
              to: candidate[key],
              effect: `loss ${cur.loss}→${res.loss}, diversity ${cur.diversity}→${res.diversity}`,
            });
            current = candidate;
            cur = res;
            improved = true;
          }
        }
      }
    }
    console.log(`sweep ${sweep + 1}: loss=${cur.loss} diversity=${cur.diversity} (evals so far: ${evals})`);
    if (!improved) break;
  }

  console.log(`\nBest found after ${evals} evaluations:`);
  console.log(`  loss ${base.loss} → ${cur.loss}, stillDown ${base.stillDown.length} → ${cur.stillDown.length}, stillBorder ${base.stillBorder.length} → ${cur.stillBorder.length}`);
  console.log(`  outfits ${base.outfitCount} → ${cur.outfitCount}, diversity ${base.diversity} → ${cur.diversity}`);
  console.log("\nProposed EngineWeights:");
  for (const k of KEYS) {
    const tag = current[k] === DEFAULT_WEIGHTS[k] ? "" : `  ← was ${DEFAULT_WEIGHTS[k]}`;
    console.log(`  ${k}: ${current[k]}${tag}`);
  }
  if (changes.length) {
    console.log("\nChange trace (per-weight, first-improvement-wins):");
    for (const c of changes) console.log(`  ${c.key}: ${c.from} → ${c.to} (${c.effect})`);
  }
  console.log("\nStill flagged:");
  for (const n of cur.stillDown) console.log(`  #${n} ${rated.get(n)?.context} — ${rated.get(n)?.descriptor}`);
  for (const n of cur.stillBorder) console.log(`  #${n} (borderline) ${rated.get(n)?.context} — ${rated.get(n)?.descriptor}`);

  if (cur.loss >= base.loss) {
    console.log("\nNo weight-only improvement found — the flagged rows need rule-content work (T-090), not scaling.");
  }
}

main();
