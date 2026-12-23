/**
 * T-170 — oracle hard-case pack evaluator.
 *
 * Replays every case in `docs/ORACLE_PACKS/hard-cases/pack.json` through the
 * current pure-TS engine rules and checks the pack's expectation:
 *   block     — hard ban or out of preferred pool (occasion/taste gate)
 *   penalize  — engine must apply a meaningful penalty (taste/heat/color/formality)
 *   soft-edge — accepted soft edge: engine must still see some signal, never crash
 *   correction— perception row (reported, not rule-evaluated)
 *
 * Wired into:
 *   - packages/engine/tests/hard-case-pack.test.ts (every CI run)
 *   - .github/workflows/heavy.yml (heavy suite report)
 *
 *   npx vite-node ml/scripts/hard_case_eval.ts
 *   npx vite-node ml/scripts/hard_case_eval.ts --json
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { emptyPreference, type Garment, type GarmentAttrs, type Occasion, type Slot } from "@styleme/schema";
import { colorRule, formalityRule, hardOccasionBan, heatFormalityPenalty, occasionCompatible, occasionTastePenalty, tasteCompatible } from "../../packages/engine/src/rules";
import { coherenceAdjustment } from "../../packages/engine/src/rules";
import { registerPenalty } from "../../packages/engine/src/register";

export const PACK_PATH = "docs/ORACLE_PACKS/hard-cases/pack.json";
const PACK_URL = new URL("../../docs/ORACLE_PACKS/hard-cases/pack.json", import.meta.url);

export interface PackPiece {
  color: string;
  slot: string;
  formality: number;
  /** T-181: b64 float32[512] — hand-pinned one-shot regression rows
   * (PR #51, Wren) added after the T-170 build; they are NOT regenerated
   * by build_hard_case_pack.ts (re-running that script would drop them).
   * Pinned values observe embedding-gated signals across head retrains. */
  embedding?: string;
}

export interface PackCase {
  id: string;
  batch: number;
  row: number;
  kind: "outfit" | "correction";
  context: string;
  occasion: string;
  tempC: number | null;
  leastBad: boolean;
  descriptor: string;
  pieces: PackPiece[];
  verdict: "down" | "borderline";
  sources: string[];
  votes: Record<string, unknown>;
  failureClass: string;
  findings: string[];
  failureReason: string;
  expectation: "block" | "penalize" | "soft-edge" | "correction";
}

export interface Pack {
  version: number;
  cases: PackCase[];
  counts?: Record<string, unknown>;
}

export interface CaseDiagnostics {
  id: string;
  failureClass: string;
  expectation: PackCase["expectation"];
  verdict: PackCase["verdict"];
  hardBan: boolean;
  occasionCompatible: boolean;
  tasteCompatible: boolean;
  tastePenalty: number;
  heatPenalty: number;
  colorClash: boolean;
  colorScore: number;
  colorText: string;
  formalityScore: number;
  formalityText: string;
  /** T-181: embedding-gated signals, reported for every case (0 without data). */
  coherenceAdjust: number;
  registerPenalty: number;
  passed: boolean;
  detail: string;
}

const COLOR_CLASH_RE =
  /fight|loud|warm tones|navy and black|isolated warm pop|earthy neutrals|pink core|clash|reads off|accidental|too many warm/i;

export function makeItems(c: PackCase): Garment[] {
  return c.pieces.map((p, i) => ({
    id: `${c.id}-${i}`,
    attrs: {
      slot: p.slot as Slot,
      colors: [p.color as GarmentAttrs["colors"][number]],
      pattern: "solid",
      fit: "regular",
      formality: p.formality as GarmentAttrs["formality"],
      season: "all",
      material: "medium",
    } as GarmentAttrs,
    status: "available",
    photoRef: "",
    addedAt: 0,
    lastWornAt: null,
    corrections: [],
    ...(p.embedding ? { embedding: p.embedding } : {}),
  }));
}

export function evaluateCase(c: PackCase): CaseDiagnostics {
  const empty: CaseDiagnostics = {
    id: c.id,
    failureClass: c.failureClass,
    expectation: c.expectation,
    verdict: c.verdict,
    hardBan: false,
    occasionCompatible: true,
    tasteCompatible: true,
    tastePenalty: 0,
    heatPenalty: 0,
    colorClash: false,
    colorScore: 0,
    colorText: "",
    formalityScore: 0,
    formalityText: "",
    coherenceAdjust: 0,
    registerPenalty: 0,
    passed: true,
    detail: "",
  };
  if (c.kind === "correction" || c.expectation === "correction") {
    return { ...empty, detail: "correction row — perception eval substrate (not rule-evaluated)" };
  }
  const items = makeItems(c);
  const occasion = c.occasion as Occasion;
  const tempC = c.tempC ?? 18;
  const prefs = emptyPreference();
  const rc = {
    context: {
      occasion,
      mood: "none" as const,
      weather: { tempC, isRaining: false },
      now: Date.UTC(2026, 11, 21),
    },
    prefs,
    wardrobeHasNeutral: true,
  };
  const hardBan = hardOccasionBan(items, occasion);
  const compatible = occasionCompatible(items, occasion, tempC);
  const tasteOk = tasteCompatible(items, occasion, tempC);
  const taste = occasionTastePenalty(items, occasion, tempC);
  const heat = heatFormalityPenalty(items, tempC, occasion);
  const color = colorRule(items, rc);
  const formality = formalityRule(items, rc);
  const colorClash = COLOR_CLASH_RE.test(color.text);
  // T-181: the embedding-gated soft signals, evaluated on every case —
  // legacy rows carry no embeddings and read exactly 0; the new
  // embedding-coherence/register rows pin their composed magnitudes.
  const coh = coherenceAdjustment(items);
  const reg = registerPenalty(items, occasion);

  let passed = false;
  let detail = "";
  if (c.failureClass === "embedding-coherence-fire") {
    // Low-coherence pairs must produce a meaningful negative adjustment —
    // observes the pair head through the exact recommend() path.
    passed = coh.score <= -0.05;
    detail = `coherence=${coh.score.toFixed(3)} (need <= -0.05) text="${coh.text ?? ""}"`;
  } else if (c.failureClass === "embedding-coherence-clean") {
    // High-coherence pairs: no phantom penalty; classic signals stay finite.
    passed = coh.score > -0.05 && Number.isFinite(formality.score) && !hardBan;
    detail = `coherence=${coh.score.toFixed(3)} (need > -0.05)`;
  } else if (c.failureClass === "embedding-register-fire") {
    // E-W2 pin: evening-register embeddings at a hot gym fire BOTH the
    // formality-heat rule (F-O1 class) and the register penalty — the
    // composed stack is the number the lead's cap-vs-suspenders ruling
    // lands on. Pass requires BOTH signals to fire.
    passed = reg.penalty >= 0.05 && heat.penalty >= 0.5;
    detail = `registerPen=${reg.penalty.toFixed(3)} heatPen=${heat.penalty.toFixed(3)} composed=${(reg.penalty + heat.penalty).toFixed(3)} note="${reg.note ?? ""}" — E-W2 pin`;
  } else if (c.failureClass === "embedding-register-clean") {
    // Minimal-register embeddings at the same context: register must stay
    // silent — a registerScale tune that leaks noise fires here.
    passed = reg.penalty === 0;
    detail = `registerPen=${reg.penalty.toFixed(3)} (need 0)`;
  } else if (c.expectation === "block") {
    passed = hardBan || !compatible || !tasteOk || taste.penalty >= 1;
    detail = `hardBan=${hardBan} compatible=${compatible} tasteOk=${tasteOk} tastePen=${taste.penalty.toFixed(2)}`;
  } else if (c.failureClass === "heat-formality") {
    // Heat/formality hard cases must carry a real numeric penalty (not just a
    // band-gate fallback) — this is the batch-03 gym-18° regression class.
    passed = hardBan || heat.penalty >= 0.5 || taste.penalty >= 0.5;
    detail = `hardBan=${hardBan} heatPen=${heat.penalty.toFixed(2)} tastePen=${taste.penalty.toFixed(2)}`;
  } else if (c.expectation === "penalize") {
    passed =
      hardBan ||
      !compatible ||
      !tasteOk ||
      taste.penalty >= 0.5 ||
      heat.penalty >= 0.5 ||
      colorClash ||
      formality.score <= 0.5;
    detail = `hardBan=${hardBan} compatible=${compatible} tasteOk=${tasteOk} tastePen=${taste.penalty.toFixed(2)} heatPen=${heat.penalty.toFixed(2)} colorClash=${colorClash} formality=${formality.score.toFixed(2)}`;
  } else {
    // soft-edge: documented accepted soft edge (T-103/F-O6). Tracked and
    // reported, not asserted — the engine may legitimately allow it.
    passed = Number.isFinite(formality.score) && Number.isFinite(color.score) && !hardBan;
    detail = `accepted soft edge (tastePen=${taste.penalty.toFixed(2)} heatPen=${heat.penalty.toFixed(2)} colorClash=${colorClash} formality=${formality.score.toFixed(2)})`;
  }
  return {
    id: c.id,
    failureClass: c.failureClass,
    expectation: c.expectation,
    verdict: c.verdict,
    hardBan,
    occasionCompatible: compatible,
    tasteCompatible: tasteOk,
    tastePenalty: Math.round(taste.penalty * 1000) / 1000,
    heatPenalty: Math.round(heat.penalty * 1000) / 1000,
    colorClash,
    colorScore: Math.round(color.score * 1000) / 1000,
    colorText: color.text,
    formalityScore: Math.round(formality.score * 1000) / 1000,
    formalityText: formality.text,
    coherenceAdjust: Math.round(coh.score * 1000) / 1000,
    registerPenalty: Math.round(reg.penalty * 1000) / 1000,
    passed,
    detail,
  };
}

export function loadPack(path?: string): Pack {
  const resolved = path ?? fileURLToPath(PACK_URL);
  return JSON.parse(readFileSync(resolved, "utf8")) as Pack;
}

export function evaluatePack(path?: string): {
  pack: Pack;
  results: CaseDiagnostics[];
  failed: CaseDiagnostics[];
} {
  const pack = loadPack(path);
  const results = pack.cases.map(evaluateCase);
  return { pack, results, failed: results.filter((r) => !r.passed) };
}

function main(): void {
  const asJson = process.argv.includes("--json");
  const diagnose = process.argv.includes("--diagnose");
  const { pack, results, failed } = evaluatePack();
  if (diagnose) {
    console.log(JSON.stringify(results, null, 1));
    return;
  }
  const byClass = new Map<string, { total: number; pass: number }>();
  for (const r of results) {
    const cur = byClass.get(r.failureClass) ?? { total: 0, pass: 0 };
    cur.total++;
    if (r.passed) cur.pass++;
    byClass.set(r.failureClass, cur);
  }
  const summary = {
    task: "T-170 hard-case eval",
    packCases: pack.cases.length,
    evaluated: results.filter((r) => r.expectation !== "correction").length,
    passed: results.filter((r) => r.passed).length,
    failed: failed.length,
    byClass: Object.fromEntries(byClass),
    failures: failed.map((f) => ({ id: f.id, class: f.failureClass, expectation: f.expectation, detail: f.detail })),
  };
  if (asJson) {
    console.log(JSON.stringify(summary, null, 2));
  } else {
    console.log(
      `T-170 hard-case pack: ${summary.passed}/${pack.cases.length} pass (${summary.failed} fail; ${summary.evaluated} rule cases).`,
    );
    for (const [cls, v] of Object.entries(byClass)) {
      console.log(`  ${cls.padEnd(22)} ${v.pass}/${v.total}`);
    }
    for (const f of failed) {
      console.log(`  FAIL ${f.id} [${f.failureClass}/${f.expectation}] ${f.detail}`);
    }
  }
  if (failed.length > 0) process.exit(1);
}

// vite-node sets process.argv[1] to the vite-node binary, so use the test
// runner env flag to avoid executing main() when imported by vitest.
if (!process.env.VITEST) main();
