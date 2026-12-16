/**
 * T-077 — oracle-verdict evaluation harness.
 *
 * Reads Anay's batch-01 verdicts (`docs/ORACLE_PACKS/verdicts.json`) and the
 * pack he actually rated (`batch-01-rated.md`), then compares each thumbs-down
 * outfit descriptor against the CURRENT regenerated pack (`batch-01.md`).
 * A verdict outfit that no longer appears is "cleared"; one that still appears
 * is "still flagged". Report-only — the learning A/B + uniqueness gates stay
 * the hard merge gates.
 *
 *   npx vite-node ml/scripts/oracle_eval.ts
 */
import { readFileSync } from "node:fs";

const VERDICTS = "docs/ORACLE_PACKS/verdicts.json";
const RATED = "docs/ORACLE_PACKS/batch-01-rated.md";
const CURRENT = "docs/ORACLE_PACKS/batch-01.md";

interface Row { n: number; context: string; descriptor: string }
interface Verdicts { thumbsDown: number[]; borderline: number[] }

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

const verdicts = JSON.parse(readFileSync(VERDICTS, "utf8")) as Verdicts;
const rated = parseRows(RATED);
const current = parseRows(CURRENT);
const currentDescriptors = new Set([...current.values()].map((r) => r.descriptor));

function report(label: string, nums: number[]): number {
  let still = 0;
  console.log(`\n${label}: ${nums.length} rated`);
  for (const n of nums) {
    const r = rated.get(n);
    if (!r) { console.log(`  #${n}: MISSING from rated pack`); continue; }
    const flagged = currentDescriptors.has(r.descriptor);
    if (flagged) still++;
    console.log(`  #${n} ${r.context} — ${flagged ? "STILL FLAGGED" : "cleared"}: ${r.descriptor}`);
  }
  return still;
}

const downStill = report("Thumbs-down", verdicts.thumbsDown);
const borderStill = report("Borderline", verdicts.borderline);
console.log(`\nSummary: thumbs-down cleared ${verdicts.thumbsDown.length - downStill}/${verdicts.thumbsDown.length}, still flagged ${downStill}; borderline still present ${borderStill}/${verdicts.borderline.length}.`);
