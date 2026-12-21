/**
 * T-160 (D1): style register — outfit-level "vibe" read over the frozen
 * MobileCLIP-S1 embeddings already persisted on garments (T-095 format:
 * 512-d raw float32 LE, base64). Pure TS: the 7-class one-vs-rest logistic
 * head is baked in as constants (`register-head-weights.ts`), so the same
 * read runs in the engine, app, and worker with no new ONNX model.
 *
 * Contract: silent without data. Garments captured before embeddings were
 * persisted (or corrupt strings) yield no register read and the consumer
 * returns zero penalty — legacy wardrobes score exactly as before.
 */
import { occasionFamily, type Garment, type Occasion, type OccasionFamily, type StyleRegister } from "@styleme/schema";
import { REGISTER_CLASSES, REGISTER_HEAD_W, REGISTER_HEAD_B } from "./register-head-weights";
import { TUNABLES } from "./tunables";

const EMBED_DIM = 512;

/** Below this per-class probability the register read is too noisy to act on. */
export const REGISTER_MIN_PROB = 0.5;

export interface StyleRegisterRead {
  top: StyleRegister;
  confidence: number;
  probs: Record<StyleRegister, number>;
}

/** Base64 (of raw float32 LE) -> Float32Array, tolerant of absent/odd input. */
function decodeEmbedding(raw: string | undefined): Float32Array | null {
  if (!raw) return null;
  try {
    const bin = atob(raw);
    if (bin.length !== EMBED_DIM * 4) return null;
    const buf = new ArrayBuffer(EMBED_DIM * 4);
    const bytes = new Uint8Array(buf);
    for (let i = 0; i < bytes.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Float32Array(buf);
  } catch {
    return null;
  }
}

/**
 * Outfit embedding = L2-normalized mean of the embedded garments, the exact
 * pooling the T-113/T-160 register battery was trained and evaluated on.
 */
export function outfitEmbedding(items: Garment[]): Float32Array | null {
  const sum = new Float64Array(EMBED_DIM);
  let n = 0;
  for (const g of items) {
    const e = decodeEmbedding(g.embedding);
    if (!e) continue;
    for (let i = 0; i < EMBED_DIM; i++) sum[i] = (sum[i] ?? 0) + (e[i] ?? 0);
    n++;
  }
  if (n === 0) return null;
  let norm = 0;
  for (let i = 0; i < EMBED_DIM; i++) {
    sum[i] = (sum[i] ?? 0) / n;
    norm += (sum[i] ?? 0) * (sum[i] ?? 0);
  }
  norm = Math.sqrt(norm);
  if (!Number.isFinite(norm) || norm < 1e-9) return null;
  const out = new Float32Array(EMBED_DIM);
  for (let i = 0; i < EMBED_DIM; i++) out[i] = (sum[i] ?? 0) / norm;
  return out;
}

/** Style-register read for an outfit; null when no garment has an embedding. */
export function styleRegister(items: Garment[]): StyleRegisterRead | null {
  const e = outfitEmbedding(items);
  if (!e) return null;
  const probs = {} as Record<StyleRegister, number>;
  let top: StyleRegister = REGISTER_CLASSES[0]!;
  let best = -1;
  for (let ci = 0; ci < REGISTER_CLASSES.length; ci++) {
    const cls = REGISTER_CLASSES[ci]!;
    const w = REGISTER_HEAD_W[ci];
    let z = REGISTER_HEAD_B[ci] ?? 0;
    if (w) {
      for (let i = 0; i < EMBED_DIM; i++) z += (w[i] ?? 0) * (e[i] ?? 0);
    }
    const p = 1 / (1 + Math.exp(-z));
    probs[cls] = p;
    if (p > best) {
      best = p;
      top = cls;
    }
  }
  return { top, confidence: best, probs };
}

/**
 * Register × occasion mismatch matrix (pod-5 D1/D2 consumer map: G1–G4, G9,
 * F-O6). Values are base penalties at probability 1.0; only registers that
 * conflict with the occasion's read are listed — workwear at office, heritage
 * at party, minimal anywhere stay neutral. Multiplied by the read's
 * probability (so low confidence barely moves the score) and by
 * `TUNABLES.registerScale`, never a gate.
 */
export const REGISTER_OCCASION_PENALTY: Record<OccasionFamily, Partial<Record<StyleRegister, number>>> = {
  office: { athleisure: 0.55, street: 0.3, boho: 0.15, evening: 0.2 },
  gym: { evening: 0.55, heritage: 0.35, workwear: 0.3, boho: 0.1, minimal: 0.05 },
  beach: { evening: 0.55, workwear: 0.3, heritage: 0.35, minimal: 0.05 },
  party: { athleisure: 0.15 },
  errands: { evening: 0.2, workwear: 0.1 },
  casual: { evening: 0.15 },
  date: { athleisure: 0.1 },
};

const REGISTER_NOTE: Record<StyleRegister, string> = {
  workwear: "workwear reads too structured here",
  street: "streetwear reads too casual here",
  athleisure: "athleisure reads too casual here",
  evening: "evening wear reads too dressed up here",
  boho: "boho reads too casual here",
  minimal: "minimal reads too plain here",
  heritage: "heritage reads too structured here",
};

/** Pure consumer over an already-computed read (exported for tests/tuning). */
export function registerPenaltyFromRead(
  read: StyleRegisterRead | null,
  occasion: Occasion,
): { penalty: number; note?: string; register?: StyleRegister } {
  if (!read) return { penalty: 0 };
  // T-167: fine-grained occasions inherit their behavioral family row.
  const row = REGISTER_OCCASION_PENALTY[occasionFamily(occasion)];
  let penalty = 0;
  let note: string | undefined;
  let hit: StyleRegister | undefined;
  // E-R5 hygiene: track the best computed v, never re-derive it.
  let maxV = 0;
  for (const cls of REGISTER_CLASSES) {
    const base = row[cls];
    if (!base) continue;
    const p = read.probs[cls] ?? 0;
    if (p < REGISTER_MIN_PROB) continue;
    const v = base * p * TUNABLES.registerScale;
    penalty += v;
    if (v > maxV) {
      maxV = v;
      hit = cls;
      note = REGISTER_NOTE[cls];
    }
  }
  if (penalty <= 0) return { penalty: 0 };
  return { penalty, note, register: hit };
}

/**
 * T-178: intra-outfit register variance. The pooled-mean read is the right
 * shape for outfit-vs-occasion coherence, but it structurally dilutes a
 * single-piece clash (one street piece in four evening garments pools
 * evening — no conflicting class clears the floor, nothing fires). This
 * reads each garment individually with the same head; a garment whose own
 * register confidently clashes with the OUTFIT's dominant register adds a
 * soft penalty, scaled like everything register — never a gate, and silent
 * without embeddings (T-160 contract).
 */
const REGISTER_VARIANCE_NOTE = "one piece fights the outfit's vibe";

export function registerVariancePenalty(items: Garment[]): {
  penalty: number;
  note?: string;
  outlier?: StyleRegister;
} {
  const perGarment = items
    .map((g) => ({ g, read: styleRegister([g]) }))
    .filter((x): x is { g: Garment; read: StyleRegisterRead } => !!x.read);
  if (perGarment.length < 2) return { penalty: 0 };
  const outfit = styleRegister(items);
  if (!outfit) return { penalty: 0 };

  // Dominant register = the outfit read's top class (same pooling the
  // occasion matrix uses), only when the pooled read is confident enough
  // to define a "vibe" at all.
  const dominant = outfit.top;
  const dominantP = outfit.probs[dominant] ?? 0;
  if (dominantP < REGISTER_MIN_PROB) return { penalty: 0 };

  let penalty = 0;
  let outlier: StyleRegister | undefined;
  let worst = 0;
  for (const { read } of perGarment) {
    const cls = read.top;
    if (cls === dominant) continue;
    // The garment's own read must be confident AND meaningfully different:
    // conflicting class above the floor, dominant class not above it.
    const p = read.probs[cls] ?? 0;
    if (p < REGISTER_MIN_PROB) continue;
    if ((read.probs[dominant] ?? 0) >= p) continue;
    const v = TUNABLES.registerScale * 0.3 * p;
    penalty += v;
    if (v > worst) {
      worst = v;
      outlier = cls;
    }
  }
  if (penalty <= 0) return { penalty: 0 };
  return { penalty, note: REGISTER_VARIANCE_NOTE, outlier };
}

/** Occasion-aware register penalty over garment embeddings (silent without data). */
export function registerPenalty(
  items: Garment[],
  occasion: Occasion,
  _tempC?: number,
): { penalty: number; note?: string; register?: StyleRegister } {
  return registerPenaltyFromRead(styleRegister(items), occasion);
}
