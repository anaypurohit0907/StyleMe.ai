/**
 * T-093 — automated-oracle judge kit.
 *
 * Judge output format (`docs/ORACLE_PACKS/judges/<batch>-<name>.json`):
 *   { "judge": "Rei", "batch": 1, "thumbsDown": [3, 10], "borderline": [19],
 *     "reasons": { "36": "why I missed it" } }
 *
 * Commands:
 *   npx vite-node ml/scripts/judge_kit.ts calibration <judge-batch01.json>
 *       Compare a judge's batch-01 ratings against Anay's 16 verdicts.
 *       Gate: >=14/16 of Anay's thumbs-down reproduced AND <=6 false downs
 *       on the 32 non-verdict rows (a judge that calls everything ugly fails).
 *
 *   npx vite-node ml/scripts/judge_kit.ts tally <pack.md> <judge1.json> [judge2.json ...] [--out file.json]
 *       Majority vote per row across independent blind judge ratings.
 *       DOWN if down votes >= floor(N/2)+1; BORDERLINE if borderline votes
 *       >= floor(N/2)+1; otherwise UP. Prints the tally + writes JSON when
 *       --out is given (canonical consensus shape, T-328).
 */
import { readFileSync, writeFileSync } from "node:fs";

const VERDICTS = "docs/ORACLE_PACKS/verdicts.json";
const RATED = "docs/ORACLE_PACKS/batch-01-rated.md";

interface Row { n: number; context: string; descriptor: string }
interface JudgeFile {
  judge: string;
  batch: number;
  thumbsDown: number[];
  borderline?: number[];
  reasons?: Record<string, string>;
}
interface Verdicts { thumbsDown: number[]; borderline: number[] }

function parseRows(path: string): Map<number, Row> {
  const out = new Map<number, Row>();
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const m = line.match(/^\|\s*(\d+)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|/);
    if (!m) continue;
    const n = Number(m[1]);
    out.set(n, { n, context: m[2]!.trim(), descriptor: m[3]!.trim() });
  }
  return out;
}

function parseJudgeBatch(raw: Record<string, unknown>): number | null {
  if (typeof raw.batch === "number" && Number.isInteger(raw.batch)) return raw.batch;
  if (typeof raw.batch === "string" && /^\d+$/.test(raw.batch)) return Number(raw.batch);
  if (typeof raw.task === "string") {
    const m = raw.task.match(/batch-?0*(\d+)/i);
    if (m) return Number(m[1]);
  }
  return null;
}

function readJudge(path: string): JudgeFile {
  const raw = JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>;
  if (typeof raw.judge !== "string" || raw.judge.length === 0) {
    throw new Error(`${path}: missing "judge" name`);
  }
  const batch = parseJudgeBatch(raw);
  if (batch === null) throw new Error(`${path}: missing numeric "batch"`);
  // T-328: tolerate legacy judge-file aliases (`down`, string batch, `task`)
  // so the script can tally batch-09's mixed judge files deterministically.
  const rawDown = raw.thumbsDown ?? raw.down;
  if (!Array.isArray(rawDown) || rawDown.some((x) => !Number.isInteger(x))) {
    throw new Error(`${path}: "thumbsDown" must be an array of row numbers`);
  }
  const borderline = Array.isArray(raw.borderline) ? raw.borderline : [];
  if (borderline.some((x) => !Number.isInteger(x))) {
    throw new Error(`${path}: "borderline" must be an array of row numbers`);
  }
  const reasons =
    raw.reasons && typeof raw.reasons === "object" ? (raw.reasons as Record<string, string>) : {};
  return {
    judge: raw.judge,
    batch,
    thumbsDown: [...new Set(rawDown as number[])].sort((a, b) => a - b),
    borderline: [...new Set(borderline as number[])].sort((a, b) => a - b),
    reasons,
  };
}

function calibration(judgePath: string): void {
  const judge = readJudge(judgePath);
  if (judge.batch !== 1) throw new Error(`${judgePath}: calibration requires batch: 1`);
  const verdicts = JSON.parse(readFileSync(VERDICTS, "utf8")) as Verdicts;
  const rated = parseRows(RATED);
  const down = new Set(verdicts.thumbsDown);
  const judged = new Set(judge.thumbsDown);

  for (const n of judged) {
    if (!rated.has(n)) throw new Error(`${judgePath}: row #${n} is not in batch-01-rated`);
  }

  const hits: number[] = [];
  const misses: number[] = [];
  for (const n of verdicts.thumbsDown) {
    if (judged.has(n)) hits.push(n);
    else misses.push(n);
  }
  const falseDowns = [...judged].filter((n) => !down.has(n));
  const cleanRows = [...rated.keys()].filter((n) => !down.has(n));
  const verdictGate = hits.length >= 14;
  const precisionGate = falseDowns.length <= 6;
  const pass = verdictGate && precisionGate;

  console.log(`Judge: ${judge.judge} · batch 01 calibration`);
  console.log(`  Anay's 16 reproduced: ${hits.length}/16 (gate >=14) ${verdictGate ? "PASS" : "FAIL"}`);
  console.log(`  False downs on 32 clean rows: ${falseDowns.length}/32 (gate <=6) ${precisionGate ? "PASS" : "FAIL"}`);
  console.log(`  Overall: ${pass ? "CALIBRATED" : "NOT CALIBRATED"}`);
  if (misses.length > 0) {
    console.log(`  Misses (need a reason in "reasons"):`);
    for (const n of misses) {
      const r = rated.get(n)!;
      const why = judge.reasons[String(n)] ?? "(no reason given)";
      console.log(`    #${n} ${r.context} — ${r.descriptor}\n       why missed: ${why}`);
    }
  }
  if (falseDowns.length > 0) {
    console.log(`  False downs:`);
    for (const n of falseDowns) {
      const r = rated.get(n)!;
      console.log(`    #${n} ${r.context} — ${r.descriptor}`);
    }
  }
  if (!pass) process.exitCode = 1;
}

function tally(args: string[]): void {
  let outPath: string | null = null;
  const positional: string[] = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--out") {
      outPath = args[++i] ?? null;
      if (!outPath) throw new Error("--out needs a path");
    } else {
      positional.push(args[i]!);
    }
  }
  const [packPath, ...judgePaths] = positional;
  if (!packPath || judgePaths.length === 0) {
    throw new Error("usage: tally <pack.md> <judge1.json> [judge2.json ...] [--out file.json]");
  }
  const rows = parseRows(packPath);
  const judges = judgePaths.map(readJudge);
  if (judges.length === 0) throw new Error("no judge files");
  const batches = new Set(judges.map((j) => j.batch));
  if (batches.size !== 1) throw new Error("judge files mix batches");
  const batch = judges[0]!.batch;
  const packMax = Math.max(...rows.keys());
  for (const j of judges) {
    for (const n of [...j.thumbsDown, ...(j.borderline ?? [])]) {
      if (!rows.has(n)) throw new Error(`${j.judge}: row #${n} is not in ${packPath}`);
    }
  }

  const N = judges.length;
  // Majority threshold: floor(N/2)+1 (4 judges → 3of4), matching the
  // canonical consensus tally shape (T-328).
  const need = Math.floor(N / 2) + 1;
  const perRow: Array<{
    n: number;
    context: string;
    descriptor: string;
    down: number;
    borderline: number;
    verdict: "DOWN" | "BORDERLINE" | "UP";
  }> = [];
  const tallyDown: number[] = [];
  const tallyBorder: number[] = [];

  for (let n = 1; n <= packMax; n++) {
    const row = rows.get(n);
    if (!row) continue;
    let d = 0;
    let b = 0;
    for (const j of judges) {
      if (j.thumbsDown.includes(n)) d++;
      else if (j.borderline?.includes(n)) b++;
    }
    let verdict: "DOWN" | "BORDERLINE" | "UP";
    if (d >= need) {
      verdict = "DOWN";
      tallyDown.push(n);
    } else if (b >= need) {
      verdict = "BORDERLINE";
      tallyBorder.push(n);
    } else {
      verdict = "UP";
    }
    perRow.push({ n, context: row.context, descriptor: row.descriptor, down: d, borderline: b, verdict });
  }

  console.log(`Batch ${batch} tally · ${rows.size} outfits · ${N} judges (${judges.map((j) => j.judge).join(", ")})`);
  for (const r of perRow) {
    if (r.verdict === "UP") continue;
    console.log(`  #${r.n} ${r.verdict} (${r.down} down, ${r.borderline} borderline) ${r.context} — ${r.descriptor}`);
  }
  console.log(`Summary: ${tallyDown.length} thumbs-down, ${tallyBorder.length} borderline, ${rows.size - tallyDown.length - tallyBorder.length} up.`);

  if (outPath) {
    // T-328: canonical consensus shape (matches tally-batch-09.json).
    const counts: Record<string, { down: number; border: number }> = {};
    const perJudge: Record<string, { down: number[]; border: number[] }> = {};
    for (const j of judges) {
      counts[j.judge] = { down: j.thumbsDown.length, border: (j.borderline ?? []).length };
      perJudge[j.judge] = { down: j.thumbsDown, border: j.borderline ?? [] };
    }
    const anyJudgeDown = [...new Set(judges.flatMap((j) => j.thumbsDown))].sort((a, b) => a - b);
    const out = {
      batch,
      judges: judges.map((j) => j.judge),
      counts,
      [`consensusDown_${need}of${N}`]: tallyDown,
      [`consensusBorder_${need}of${N}`]: tallyBorder,
      anyJudgeDown,
      perJudge,
    };
    writeFileSync(outPath, JSON.stringify(out, null, 2) + "\n");
    console.log(`wrote ${outPath}`);
  }
}

const [cmd, ...rest] = process.argv.slice(2);
try {
  if (cmd === "calibration") {
    const file = rest[0];
    if (!file) throw new Error("usage: calibration <judge-batch01.json>");
    calibration(file);
  } else if (cmd === "tally") {
    tally(rest);
  } else {
    console.error("usage: judge_kit.ts calibration <file> | tally <pack.md> <judge.json...> [--out file]");
    process.exitCode = 2;
  }
} catch (err) {
  console.error(`judge_kit: ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
}
