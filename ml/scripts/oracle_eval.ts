/**
 * T-077/T-097 — oracle-verdict evaluation harness (batch-01 + batch-02).
 *
 * Reads Anay's verdicts and the packs he actually rated
 * (`batch-01-rated.md`, `batch-02-rated.md`), then compares each verdict
 * outfit descriptor against the CURRENT regenerated packs (`batch-01.md`,
 * `batch-02.md`). A verdict outfit that no longer appears is "cleared"; one
 * that still appears is "still flagged". Report-only — the learning A/B +
 * uniqueness + fuzz gates stay the hard merge gates.
 *
 *   npx vite-node ml/scripts/oracle_eval.ts
 */
import { existsSync, readFileSync } from "node:fs";

const BATCHES = [
  {
    label: "batch-01",
    verdicts: "docs/ORACLE_PACKS/verdicts.json",
    rated: "docs/ORACLE_PACKS/batch-01-rated.md",
    current: "docs/ORACLE_PACKS/batch-01.md",
  },
  {
    label: "batch-02",
    verdicts: "docs/ORACLE_PACKS/verdicts-batch-02.json",
    rated: "docs/ORACLE_PACKS/batch-02-rated.md",
    current: "docs/ORACLE_PACKS/batch-02.md",
  },
  // T-301 (batch-06 wave): frozen 77-row verdict pack vs the current-engine
  // regen. T-301 gate: all 30 thumbs-down + 12 borderlines must clear (the
  // same context+pieces must no longer be offered clean).
  {
    label: "batch-06",
    verdicts: "docs/ORACLE_PACKS/verdicts-batch-06.json",
    rated: "docs/ORACLE_PACKS/batch-06.md",
    current: "docs/ORACLE_PACKS/batch-06-regen.md",
  },
] as const;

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

function report(
  label: string,
  rated: Map<number, Row>,
  current: Map<number, Row>,
  nums: number[],
): number {
  // T-102: match on context + descriptor — the same pieces in a different
  // context (e.g. rated beach 30° vs regenerated casual 22°) is not the
  // flagged outfit.
  const currentDescriptors = new Set(
    [...current.values()].map((r) => `${r.context}|${r.descriptor}`),
  );
  let still = 0;
  console.log(`\n${label}: ${nums.length} rated`);
  for (const n of nums) {
    const r = rated.get(n);
    if (!r) { console.log(`  #${n}: MISSING from rated pack`); continue; }
    const flagged = currentDescriptors.has(`${r.context}|${r.descriptor}`);
    if (flagged) still++;
    console.log(`  #${n} ${r.context} — ${flagged ? "STILL FLAGGED" : "cleared"}: ${r.descriptor}`);
  }
  return still;
}

let totalDown = 0;
let clearedDown = 0;
let totalBorder = 0;
let clearedBorder = 0;

for (const b of BATCHES) {
  if (!existsSync(b.verdicts) || !existsSync(b.rated) || !existsSync(b.current)) {
    console.log(`\n${b.label}: skipped — missing ${[b.verdicts, b.rated, b.current].find((f) => !existsSync(f))} (run the regen first)`);
    continue;
  }
  const verdicts = JSON.parse(readFileSync(b.verdicts, "utf8")) as Verdicts;
  const rated = parseRows(b.rated);
  const current = parseRows(b.current);
  const downStill = report("Thumbs-down", rated, current, verdicts.thumbsDown);
  const borderStill = report("Borderline", rated, current, verdicts.borderline);
  const downCleared = verdicts.thumbsDown.length - downStill;
  const borderCleared = verdicts.borderline.length - borderStill;
  totalDown += verdicts.thumbsDown.length;
  clearedDown += downCleared;
  totalBorder += verdicts.borderline.length;
  clearedBorder += borderCleared;
  console.log(
    `\n${b.label} summary: thumbs-down cleared ${downCleared}/${verdicts.thumbsDown.length}, still flagged ${downStill}; ` +
      `borderline cleared ${borderCleared}/${verdicts.borderline.length}, still present ${borderStill}.`,
  );
}

console.log(
  `\nOverall: thumbs-down cleared ${clearedDown}/${totalDown}, still flagged ${totalDown - clearedDown}; ` +
    `borderline cleared ${clearedBorder}/${totalBorder}, still present ${totalBorder - clearedBorder}.`,
);
