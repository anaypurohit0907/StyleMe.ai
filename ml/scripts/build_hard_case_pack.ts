/**
 * T-170 — build the persistent oracle hard-case pack.
 *
 * Mines every thumbs-down / borderline row from:
 *   - Anay verdicts batch-01 (`verdicts.json`) + batch-02 (`verdicts-batch-02.json`)
 *   - judge majority tallies batch-02/03/04 (`judges/tally-batch-0*.json`)
 *   - judge free-text reasons (`judges/batch-0*-*.json`)
 *   - optional flywheel correction rows (`ml/data/corrections.jsonl`, T-126 shape,
 *     or garment manifests with `corrections[]`) when the data is present.
 *
 * Each case gets a normalized descriptor, parsed pieces, sources/votes, a
 * failure class + finding id, and an engine expectation used by
 * `hard_case_eval.ts` / `packages/engine/tests/hard-case-pack.test.ts`.
 *
 *   npx vite-node ml/scripts/build_hard_case_pack.ts
 *   npx vite-node ml/scripts/build_hard_case_pack.ts --corrections ml/data/corrections.jsonl
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const ROOT = "docs/ORACLE_PACKS";
const OUT = join(ROOT, "hard-cases/pack.json");

type Verdict = "down" | "borderline";
type Expectation = "block" | "penalize" | "soft-edge" | "correction";

interface Piece {
  color: string;
  slot: string;
  formality: number;
  /** T-181: b64 float32[512] embedding — the hand-authored pack rows carry
   * weight-derived synthetic vectors (see the emb-* cases in pack.json);
   * parsed-descriptor rows never populate this. */
  embedding?: string;
}

interface ParsedRow {
  n: number;
  context: string;
  descriptor: string;
  pieces: Piece[];
  occasion: string;
  tempC: number;
  leastBad: boolean;
}

interface TallyRow extends ParsedRow {
  down: number;
  borderline: number;
  verdict: string;
}

interface HardCase {
  id: string;
  batch: number;
  row: number;
  kind: "outfit" | "correction";
  context: string;
  occasion: string;
  tempC: number | null;
  leastBad: boolean;
  descriptor: string;
  pieces: Piece[];
  verdict: Verdict;
  sources: string[];
  votes: Record<string, unknown>;
  failureClass: string;
  findings: string[];
  failureReason: string;
  expectation: Expectation;
}

const FINDING_CLASS: Record<string, string> = {
  "F-O1": "heat-formality",
  "F-O2": "party-underdressed",
  "F-O3": "color-clash",
  "F-O4": "color-clash",
  "F-O5": "seasonal-palette",
  "F-N1": "heat-formality",
  "F-N2": "occasion-overdressed",
  "F-N3": "occasion-underdressed",
  "F-N4": "color-clash",
  "F-N5": "color-clash",
  "F-N6": "pack-generator-gap",
};

const BLOCK_CLASSES = new Set([
  "occasion-ban",
  "occasion-underdressed",
  "party-underdressed",
]);

const SOFT_CLASSES = new Set(["shoe-body-gap", "taste-edge", "coherence"]);

function normalizeDescriptor(raw: string): string {
  return raw
    .split(";")
    .map((s) => s.trim().replace(/^[^\s]+\s+/, "").replace(/\s+/g, " "))
    .filter(Boolean)
    .sort()
    .join("; ");
}

function parsePieces(descriptor: string): Piece[] {
  const out: Piece[] = [];
  for (const part of descriptor.split(";")) {
    const m = part.trim().match(/([a-z]+)\s+(top|bottom|dress|shoes|outerwear|accessory)·f([1-5])/);
    if (!m) continue;
    out.push({ color: m[1]!, slot: m[2]!, formality: Number(m[3]) });
  }
  return out;
}

function parseContext(context: string): { occasion: string; tempC: number; leastBad: boolean } {
  const m = context.match(/^([a-z-]+)\s+(-?\d+)°/);
  return {
    occasion: m?.[1] ?? "casual",
    tempC: m ? Number(m[2]) : 18,
    leastBad: /least-bad/i.test(context),
  };
}

function toParsedRow(n: number, context: string, descriptor: string): ParsedRow {
  const ctx = parseContext(context);
  return {
    n,
    context: context.replace(/\s*·\s*least-bad\s*/i, "").trim(),
    descriptor: normalizeDescriptor(descriptor),
    pieces: parsePieces(descriptor),
    ...ctx,
  };
}

function parseMarkdownRows(path: string): Map<number, ParsedRow> {
  const out = new Map<number, ParsedRow>();
  if (!existsSync(path)) return out;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const m = line.match(/^\|\s*(\d+)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|/);
    if (!m) continue;
    const n = Number(m[1]);
    out.set(n, toParsedRow(n, m[2]!.trim(), m[3]!.trim()));
  }
  return out;
}

function loadTally(batch: number): Map<number, TallyRow> {
  const path = join(ROOT, `judges/tally-batch-0${batch}.json`);
  const out = new Map<number, TallyRow>();
  if (!existsSync(path)) return out;
  const data = JSON.parse(readFileSync(path, "utf8")) as {
    perRow?: Array<{ n: number; context: string; descriptor: string; down: number; borderline: number; verdict: string }>;
  };
  for (const r of data.perRow ?? []) {
    const parsed = toParsedRow(r.n, r.context, r.descriptor);
    out.set(r.n, { ...parsed, down: r.down, borderline: r.borderline, verdict: r.verdict });
  }
  return out;
}

function loadJudgeReasons(batch: number): Map<number, string[]> {
  const dir = join(ROOT, "judges");
  const out = new Map<number, string[]>();
  if (!existsSync(dir)) return out;
  for (const file of readdirSync(dir)) {
    if (!file.startsWith(`batch-0${batch}-`) || !file.endsWith(".json")) continue;
    const j = JSON.parse(readFileSync(join(dir, file), "utf8")) as {
      reasons?: Record<string, string>;
    };
    for (const [row, text] of Object.entries(j.reasons ?? {})) {
      const n = Number(row);
      if (!Number.isFinite(n)) continue;
      const list = out.get(n) ?? [];
      list.push(`${(j as { judge?: string }).judge ?? "judge"}: ${text}`);
      out.set(n, list);
    }
  }
  return out;
}

function expandRowNumbers(text: string): number[] {
  const nums: number[] = [];
  for (const m of text.matchAll(/(\d+)\s*[-–]\s*(\d+)/g)) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    if (b >= a && b - a <= 80) for (let i = a; i <= b; i++) nums.push(i);
  }
  for (const m of text.matchAll(/\b(\d{1,3})\b/g)) nums.push(Number(m[1]));
  return nums;
}

/** Parse `F-O1 ... (34,35,36): ...` reasoning entries → row → findings. */
function parseFindings(reasoning: Record<string, string> | undefined): Map<number, string[]> {
  const out = new Map<number, string[]>();
  if (!reasoning) return out;
  for (const [key, text] of Object.entries(reasoning)) {
    const finding = key.match(/^(F-[A-Z]\d+)/)?.[1] ?? key;
    const beforeColon = text.split(":")[0] ?? text;
    for (const n of expandRowNumbers(beforeColon)) {
      const list = out.get(n) ?? [];
      if (!list.includes(finding)) list.push(finding);
      out.set(n, list);
    }
  }
  return out;
}

function classifyFromText(text: string): { failureClass: string; findings: string[] } {
  const t = text.toLowerCase();
  const findings = [...new Set([...text.matchAll(/F-[A-Z]\d+/g)].map((m) => m[0]))];
  if (/pack-generator|slot-starved|no outerwear|generator gap/.test(t)) {
    return { failureClass: "pack-generator-gap", findings };
  }
  if (
    /(\bdress(?:es)?\b.*\bgym\b|\bgym\b.*\bdress(?:es)?\b|formal dress.*(gym|beach)|smart shoes at|hard ban|banned)/.test(t)
  ) {
    return { failureClass: "occasion-ban", findings };
  }
  if (/office floor|all-f2|underdressed|too casual|f-n3/.test(t)) {
    return { failureClass: "occasion-underdressed", findings };
  }
  if (/overdressed|too formal|too dressy|f-n2|formal-at-heat|gate-escape|occasion escape|band 1-3/.test(t)) {
    return { failureClass: "occasion-overdressed", findings };
  }
  if (/party/.test(t) && /(under|white shoes|f2 shoes|casual|errands|f-o2)/.test(t)) {
    return { failureClass: "party-underdressed", findings };
  }
  if (
    /f-o4|f-n4|f-o3|f-n5|clash|warm stack|warm-on-warm|red[- ]?pop|red shoes|complement|loud|navy.*black|black.*navy|pink.*green|green.*pink|teal.*red|red.*teal|rust.*red|red.*rust|orange.*green|orange.*red|ketchup|mustard/.test(
      t,
    )
  ) {
    return { failureClass: "color-clash", findings };
  }
  if (
    /f-o1|f-n1|gym|beach|heat|32°|35°|28°/.test(t) &&
    /(f3|f4|f5|formal|dress|structured|accessor|dressed-up|dressy)/.test(t)
  ) {
    return { failureClass: "heat-formality", findings };
  }
  if (/f-o6|sneaker|formality gap|dressy.*sneaker|sneaker.*dress|shoe.*gap|under f4|f2 (loafers|shoes?)/.test(t)) {
    return { failureClass: "shoe-body-gap", findings };
  }
  if (/pattern/.test(t)) return { failureClass: "pattern-clash", findings };
  if (/silhouette|proportion|fit\b/.test(t)) return { failureClass: "silhouette-fit", findings };
  if (/coherence|least-bad/.test(t)) return { failureClass: "coherence", findings };
  if (/subtype/.test(t)) return { failureClass: "subtype-fit", findings };
  return { failureClass: "", findings };
}

function classifyHeuristic(row: ParsedRow): string {
  const avg =
    row.pieces.length > 0
      ? row.pieces.reduce((s, p) => s + p.formality, 0) / row.pieces.length
      : 2;
  const colors = new Set(row.pieces.map((p) => p.color));
  const loud =
    (colors.has("pink") && colors.has("green")) ||
    (colors.has("teal") && colors.has("red")) ||
    (colors.has("rust") && colors.has("red")) ||
    (colors.has("orange") && colors.has("green")) ||
    (colors.has("orange") && colors.has("red")) ||
    (colors.has("yellow") && colors.has("green")) ||
    (colors.has("navy") && colors.has("black"));
  const shoes = row.pieces.find((p) => p.slot === "shoes");
  const body = row.pieces.filter((p) => ["top", "bottom", "dress"].includes(p.slot));
  const bodyAvg = body.length > 0 ? body.reduce((s, p) => s + p.formality, 0) / body.length : avg;
  if (shoes && body.length > 0 && shoes.formality - bodyAvg >= 1.5) return "shoe-body-gap";
  if (row.occasion === "gym" || row.occasion === "beach") return "heat-formality";
  if (row.occasion === "office" && avg < 3) return "occasion-underdressed";
  if (row.occasion === "party" && avg < 3) return "party-underdressed";
  if (avg >= 4 && ["casual", "errands", "office"].includes(row.occasion)) {
    return "occasion-overdressed";
  }
  if (loud) return "color-clash";
  return "taste-edge";
}

function expectationFor(failureClass: string, verdict: Verdict): Expectation {
  if (SOFT_CLASSES.has(failureClass)) return "soft-edge";
  if (BLOCK_CLASSES.has(failureClass)) return verdict === "down" ? "block" : "penalize";
  if (failureClass === "color-clash" || failureClass === "heat-formality") {
    return verdict === "down" ? "penalize" : "soft-edge";
  }
  if (failureClass === "occasion-overdressed") return "penalize";
  if (failureClass === "seasonal-palette" || failureClass === "pattern-clash" || failureClass === "silhouette-fit" || failureClass === "subtype-fit") {
    return verdict === "down" ? "penalize" : "soft-edge";
  }
  return "penalize";
}

function parseArgs(): { corrections: string[] } {
  const args = process.argv.slice(2);
  const corrections: string[] = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--corrections" && args[i + 1]) corrections.push(args[++i]!);
  }
  const defaultPath = "ml/data/corrections.jsonl";
  if (corrections.length === 0 && existsSync(defaultPath)) corrections.push(defaultPath);
  return { corrections };
}

function loadCorrections(paths: string[]): HardCase[] {
  const out: HardCase[] = [];
  for (const path of paths) {
    if (!existsSync(path)) continue;
    let idx = 0;
    for (const line of readFileSync(path, "utf8").split("\n")) {
      if (!line.trim()) continue;
      let row: Record<string, unknown>;
      try {
        row = JSON.parse(line) as Record<string, unknown>;
      } catch {
        continue;
      }
      // T-126 export shape: {attr, value, embedding, at}
      if (typeof row.attr === "string" && row.value !== undefined) {
        idx++;
        out.push({
          id: `corr-${idx}`,
          batch: 0,
          row: idx,
          kind: "correction",
          context: "user correction",
          occasion: "casual",
          tempC: null,
          leastBad: false,
          descriptor: `${row.attr}: → ${String(row.value)}`,
          pieces: [],
          verdict: "down",
          sources: ["corrections"],
          votes: {},
          failureClass: `perception-${row.attr}`,
          findings: [],
          failureReason: `user corrected ${row.attr} to ${String(row.value)}`,
          expectation: "correction",
        });
      }
    }
  }
  return out;
}

function main(): void {
  const { corrections } = parseArgs();
  const v1 = JSON.parse(readFileSync(join(ROOT, "verdicts.json"), "utf8")) as {
    thumbsDown: number[];
    borderline: number[];
    reasoning?: Record<string, string>;
  };
  const v2 = JSON.parse(readFileSync(join(ROOT, "verdicts-batch-02.json"), "utf8")) as {
    thumbsDown: number[];
    borderline: number[];
    reasoning?: Record<string, string>;
  };

  const rowsByBatch: Record<number, Map<number, ParsedRow>> = {
    1: parseMarkdownRows(join(ROOT, "batch-01-rated.md")),
    2: new Map(),
    3: new Map(),
    4: new Map(),
  };
  const tallies: Record<number, Map<number, TallyRow>> = {
    2: loadTally(2),
    3: loadTally(3),
    4: loadTally(4),
  };
  for (const b of [2, 3, 4]) {
    for (const [n, row] of tallies[b]!) rowsByBatch[b]!.set(n, row);
  }
  // Batch-02 Anay verdicts used the 62-row rated pack; tallies carry all 62.
  for (const [n, row] of parseMarkdownRows(join(ROOT, "batch-02-rated.md"))) {
    if (!rowsByBatch[2]!.has(n)) rowsByBatch[2]!.set(n, row);
  }

  const findingsByBatch: Record<number, Map<number, string[]>> = {
    1: parseFindings(v1.reasoning),
    2: parseFindings(v2.reasoning),
    3: new Map(),
    4: new Map(),
  };
  const reasonsByBatch: Record<number, Map<number, string[]>> = {
    2: loadJudgeReasons(2),
    3: loadJudgeReasons(3),
    4: loadJudgeReasons(4),
  };

  const cases: HardCase[] = [];
  let skippedGeneratorGap = 0;

  const addCase = (
    batch: number,
    n: number,
    verdict: Verdict,
    sources: string[],
    votes: Record<string, unknown>,
    anayFindingReason?: string,
  ) => {
    const row = rowsByBatch[batch]?.get(n);
    if (!row) return;
    const findings = findingsByBatch[batch]?.get(n) ?? [];
    const judgeText = (reasonsByBatch[batch]?.get(n) ?? []).join(" || ");
    const text = `${anayFindingReason ?? ""} ${judgeText}`.trim();
    let failureClass = "";
    let findingsFinal = findings;
    if (findings.length > 0) {
      for (const f of findings) {
        const c = FINDING_CLASS[f];
        if (c && c !== "pack-generator-gap") {
          failureClass = c;
          break;
        }
      }
      if (!failureClass && findings.includes("F-N6")) failureClass = "pack-generator-gap";
    }
    if (!failureClass) {
      const fromText = classifyFromText(text);
      failureClass = fromText.failureClass;
      if (findingsFinal.length === 0 && fromText.findings.length > 0) findingsFinal = fromText.findings;
    }
    if (!failureClass) failureClass = classifyHeuristic(row);
    if (failureClass === "pack-generator-gap") {
      skippedGeneratorGap++;
      return;
    }
    cases.push({
      id: `b${batch}-${n}`,
      batch,
      row: n,
      kind: "outfit",
      context: row.context,
      occasion: row.occasion,
      tempC: row.tempC,
      leastBad: row.leastBad,
      descriptor: row.descriptor,
      pieces: row.pieces,
      verdict,
      sources,
      votes,
      failureClass,
      findings: findingsFinal,
      failureReason: (anayFindingReason || judgeText || failureClass).slice(0, 400),
      expectation: expectationFor(failureClass, verdict),
    });
  };

  // Batch 01 — Anay verdicts only.
  const v1Down = new Set(v1.thumbsDown);
  const v1Border = new Set(v1.borderline);
  for (const n of [...new Set([...v1Down, ...v1Border])].sort((a, b) => a - b)) {
    const findings = findingsByBatch[1]!.get(n) ?? [];
    const reason = findings.map((f) => v1.reasoning?.[f] ?? "").join(" ");
    addCase(1, n, v1Down.has(n) ? "down" : "borderline", ["anay"], { anay: v1Down.has(n) ? "down" : "borderline" }, reason);
  }

  // Batch 02 — Anay verdicts + judge tally (union of flagged rows).
  const v2Down = new Set(v2.thumbsDown);
  const v2Border = new Set(v2.borderline);
  const b2Rows = new Set<number>([...v2Down, ...v2Border]);
  for (const [n, t] of tallies[2]!) {
    if (t.verdict === "DOWN" || t.verdict === "BORDERLINE") b2Rows.add(n);
  }
  for (const n of [...b2Rows].sort((a, b) => a - b)) {
    const t = tallies[2]!.get(n);
    const anayDown = v2Down.has(n);
    const anayBorder = v2Border.has(n);
    const judgeDown = t?.verdict === "DOWN";
    const judgeBorder = t?.verdict === "BORDERLINE";
    if (!anayDown && !anayBorder && !judgeDown && !judgeBorder) continue;
    const verdict: Verdict = anayDown || judgeDown ? "down" : "borderline";
    const sources = [anayDown || anayBorder ? "anay" : "", "judges"].filter(Boolean);
    const votes: Record<string, unknown> = {};
    if (anayDown || anayBorder) votes.anay = anayDown ? "down" : "borderline";
    if (t) votes.judges = { down: t.down, borderline: t.borderline, verdict: t.verdict };
    const findings = findingsByBatch[2]!.get(n) ?? [];
    const reason = findings.map((f) => v2.reasoning?.[f] ?? "").join(" ");
    addCase(2, n, verdict, sources, votes, reason);
  }

  // Batch 03/04 — judge majority tallies.
  for (const batch of [3, 4]) {
    for (const [n, t] of tallies[batch]!) {
      if (t.verdict !== "DOWN" && t.verdict !== "BORDERLINE") continue;
      addCase(
        batch,
        n,
        t.verdict === "DOWN" ? "down" : "borderline",
        ["judges"],
        { judges: { down: t.down, borderline: t.borderline, verdict: t.verdict } },
      );
    }
  }

  const correctionCases = loadCorrections(corrections);
  const all = [...cases, ...correctionCases].sort(
    (a, b) => a.batch - b.batch || a.row - b.row || a.id.localeCompare(b.id),
  );

  const byClass: Record<string, number> = {};
  for (const c of all) byClass[c.failureClass] = (byClass[c.failureClass] ?? 0) + 1;

  const pack = {
    version: 1,
    task: "T-170",
    generatedAt: new Date().toISOString(),
    description:
      "Persistent oracle hard-case regression pack mined from Anay verdicts (batch-01/02), judge tallies/reasons (batch-02/03/04), and optional flywheel corrections. Re-run hard_case_eval.ts / engine tests on every perception or rule change.",
    sources: {
      verdicts: ["verdicts.json", "verdicts-batch-02.json"],
      tallies: ["judges/tally-batch-02.json", "judges/tally-batch-03.json", "judges/tally-batch-04.json"],
      judgeReasons: "judges/batch-0{2,3,4}-*.json",
      corrections: corrections,
      skippedGeneratorGap,
      correctionRows: correctionCases.length,
    },
    counts: {
      total: all.length,
      byClass,
      byVerdict: {
        down: all.filter((c) => c.verdict === "down").length,
        borderline: all.filter((c) => c.verdict === "borderline").length,
      },
    },
    cases: all,
  };

  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(pack, null, 2) + "\n");
  console.log(
    `wrote ${OUT} — ${all.length} cases (${pack.counts.byVerdict.down} down, ${pack.counts.byVerdict.borderline} borderline); skipped ${skippedGeneratorGap} generator-gap rows; corrections ${correctionCases.length}`,
  );
  console.log("byClass:", JSON.stringify(byClass));
}

main();
