/**
 * Pair-coherence head (T-095/T-141): a small logistic scorer over frozen
 * MobileCLIP-S1 garment embeddings. The baked weights are T-141's v5 union
 * retrain on DeepFashion2 + T-104 flywheel pairs (street-val AUC 0.8825,
 * DF2-val 0.9745; artifact 0.9849/0.8825); T-080's original DF2-only signal
 * check was held-out AUC 0.982 (n_val 4,811). Pure TS — the weights are
 * baked in as constants, so the same score runs in the engine offline, in
 * the app, and in the worker with no ONNX runtime.
 *
 * Contract: silent without data. Garments captured before the embedding
 * was persisted have `embedding` unset — the rule returns score 0 with no
 * reason, exactly as if it did not exist, so old wardrobes are unaffected.
 */
import type { Garment } from "@styleme/schema";

// Logistic head weights, [e1, e2, |e1-e2|] -> logit, from
// ml/models/pair_coherence_head.onnx (seed 0, photo-split). 1536 + 1 values.
import { PAIR_HEAD_W, PAIR_HEAD_B } from "./pair-head-weights";

export interface PairCoherenceResult {
  /** Mean pair probability across embedded pairs; 0 when no data. */
  score: number;
  text?: string;
}

export interface PairCandidate {
  garment: Garment;
  /** Symmetric pair-head probability in [0, 1]. */
  probability: number;
}

/** Base64 (of raw float32 LE) -> Float32Array, tolerant of absent/odd input. */
function decodeEmbedding(raw: string | undefined): Float32Array | null {
  if (!raw) return null;
  try {
    const bin = atob(raw);
    if (bin.length !== 512 * 4) return null;
    const buf = new ArrayBuffer(512 * 4);
    const bytes = new Uint8Array(buf);
    for (let i = 0; i < bytes.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Float32Array(buf);
  } catch {
    return null;
  }
}

/** P(pair) for one embedded garment pair — the exported logistic head. */
export function pairProbability(e1: Float32Array, e2: Float32Array): number {
  let z = PAIR_HEAD_B;
  const n = e1.length;
  for (let i = 0; i < n; i++) {
    const a = e1[i] ?? 0;
    const b = e2[i] ?? 0;
    z += (PAIR_HEAD_W[i] ?? 0) * a + (PAIR_HEAD_W[n + i] ?? 0) * b +
      (PAIR_HEAD_W[2 * n + i] ?? 0) * Math.abs(a - b);
  }
  return 1 / (1 + Math.exp(-z));
}

/**
 * Outfit-level coherence: mean pair probability over all embedded pairs.
 * Garments without embeddings are skipped; if fewer than two embedded
 * pieces remain, the result is neutral (score 0, no text).
 */
export function pairCoherence(items: Garment[]): PairCoherenceResult {
  const emb = items
    .map((g) => decodeEmbedding(g.embedding))
    .filter((e): e is Float32Array => e !== null);
  if (emb.length < 2) return { score: 0 };
  let sum = 0;
  let pairs = 0;
  for (let i = 0; i < emb.length; i++) {
    for (let j = i + 1; j < emb.length; j++) {
      sum += pairProbability(emb[i]!, emb[j]!);
      pairs++;
    }
  }
  const mean = sum / pairs;
  return {
    score: mean,
    text: mean >= 0.75 ? "The pieces read as a real outfit." : undefined,
  };
}

/**
 * T-169: symmetric pair-head affinity. The logistic weights are not
 * order-symmetric (e1 and e2 have separate weight blocks), so browse
 * ranking averages both orientations to make "A pairs with B" == "B pairs
 * with A".
 */
export function pairAffinity(e1: Float32Array, e2: Float32Array): number {
  return (pairProbability(e1, e2) + pairProbability(e2, e1)) / 2;
}

/**
 * T-169: rank the user's own wardrobe against one garment using the
 * pair-coherence head. Silent without data: returns [] when the base has no
 * valid embedding or no candidate has one. Excludes the base itself.
 */
export function rankPairCandidates(
  base: Garment,
  candidates: Garment[],
  limit = 3,
): PairCandidate[] {
  const baseEmb = decodeEmbedding(base.embedding);
  if (!baseEmb) return [];
  const scored: PairCandidate[] = [];
  for (const g of candidates) {
    if (g.id === base.id) continue;
    // T-178: retired pieces are no longer part of the wearable wardrobe.
    if (g.status === "retired") continue;
    const emb = decodeEmbedding(g.embedding);
    if (!emb) continue;
    scored.push({ garment: g, probability: pairAffinity(baseEmb, emb) });
  }
  scored.sort(
    (a, b) =>
      b.probability - a.probability || a.garment.id.localeCompare(b.garment.id),
  );
  return scored.slice(0, Math.max(0, limit));
}
