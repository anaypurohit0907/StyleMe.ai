/**
 * On-device garment tagging.
 *
 * Production path (after Colab notebook 01 ships its bundle):
 *   1. MobileCLIP-S0 TFLite (image tower) → 512-d embedding
 *   2. cosine(embedding, prompt_embeddings) → zero-shot attribute labels
 *   3. optional linear probes (probes.json) override weak attributes
 *
 * The TFLite runtime for React Native is @tensorflow/tfjs-react-native
 * (native module → needs a dev build / EAS, not Expo Go). See
 * src/vision/README.md for the exact wiring.
 *
 * Until the bundle + dev build exist, `mockTagger` keeps the whole product
 * loop working end-to-end (capture → tags → engine → learning). Mock tags
 * are deterministic per photo so the UI is stable across re-renders.
 */
import type { GarmentAttrs } from "@styleme/schema";

export interface TaggedGarment {
  attrs: GarmentAttrs;
  /** Slot-model confidence (0..1); 0 when the model was unavailable. */
  slotConfidence: number;
}

export interface VisionTagger {
  /** uri: camera capture uri. Returns best-guess attrs (user confirms/corrects). */
  tag(uri: string): Promise<GarmentAttrs>;
  /** Optional confidence-aware path for the camera-first gate (T-072). */
  tagWithConfidence?(uri: string): Promise<TaggedGarment>;
  readonly name: string;
  /** T-207: true when the real model failed to load and tag() is on mock fallback. */
  readonly degraded?: boolean;
  /** T-251: optional async probe — attempts the real model load and reports health. */
  checkHealth?(): Promise<boolean>;
}

const SLOTS = ["top", "bottom", "dress", "shoes", "outerwear", "accessory"] as const;
const COLORS = [
  "black", "white", "cream", "grey", "navy", "tan", "brown",
  "red", "orange", "yellow", "green", "teal", "blue", "purple", "pink", "rust",
] as const;
const PATTERNS = ["solid", "solid", "solid", "striped", "check", "floral", "graphic"] as const;
const FITS = ["slim", "regular", "regular", "relaxed", "oversized"] as const;
const SEASONS = ["warm", "cool", "all", "all", "all"] as const;
const MATERIALS = ["light", "medium", "medium", "heavy"] as const;

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)]!;
}

/** Deterministic pseudo-tagger. Replace with TFLiteTagger when the bundle lands. */
export const mockTagger: VisionTagger = {
  name: "mock",
  async tagWithConfidence(uri: string): Promise<TaggedGarment> {
    // Demo path: keep the camera-first loop smooth; attributes stay editable.
    return { attrs: await this.tag(uri), slotConfidence: 0.9 };
  },
  async tag(uri: string): Promise<GarmentAttrs> {
    const rng = mulberry32(hash(uri));
    const c1 = pick(rng, COLORS);
    const two = rng() < 0.35;
    let c2 = pick(rng, COLORS);
    if (two && c2 === c1) c2 = pick(rng, COLORS);
    const slot = pick(rng, SLOTS);
    return {
      slot,
      colors: two ? [c1, c2] : [c1],
      pattern: pick(rng, PATTERNS),
      fit: pick(rng, FITS),
      formality: 1 + Math.floor(rng() * 5),
      season: pick(rng, SEASONS),
      material: pick(rng, MATERIALS),
    };
  },
};

/**
 * T-189: serialize tagger calls on one shared instance.
 *
 * The app-start retag backfill (T-175), DNA re-scan, and capture all share
 * `getVisionTagger()`. OnnxTagger.tag() clears/sets `lastEmbedding` mid-call
 * and awaits several heads before resolving; interleaved calls would both
 * race native inference and let one call's embedding overwrite another's.
 * A promise queue makes tag()/tagWithConfidence() strictly sequential, so a
 * caller's snapshot of `lastEmbedding` right after its awaited call is its
 * own embedding. `lastEmbedding` is forwarded via getter for existing
 * readers (capture/dna/retag).
 */
function serializeTagger(inner: VisionTagger): VisionTagger {
  let chain: Promise<void> = Promise.resolve();
  const run = <T>(fn: () => Promise<T>): Promise<T> => {
    const next = chain.then(fn, fn);
    chain = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  };
  const wrapped: VisionTagger & { lastEmbedding?: string } = {
    name: inner.name,
    tag: (uri: string) => run(() => inner.tag(uri)),
    ...(inner.tagWithConfidence
      ? {
          tagWithConfidence: (uri: string) =>
            run(() => inner.tagWithConfidence!(uri)),
        }
      : {}),
    ...(inner.checkHealth ? { checkHealth: () => inner.checkHealth!() } : {}),
  };
  Object.defineProperty(wrapped, "lastEmbedding", {
    get() {
      return (inner as { lastEmbedding?: string }).lastEmbedding;
    },
    enumerable: true,
  });
  Object.defineProperty(wrapped, "degraded", {
    get() {
      return Boolean((inner as { degraded?: boolean }).degraded);
    },
    enumerable: true,
  });
  return wrapped;
}

let active: VisionTagger = serializeTagger(mockTagger);

/** Swap in the real tagger once the TFLite bundle is wired up. */
export function setVisionTagger(t: VisionTagger): void {
  active = serializeTagger(t);
}

export function getVisionTagger(): VisionTagger {
  return active;
}

/** T-207: honest model status for the DNA screen (name + mock-fallback flag). */
export function getTaggerHealth(): { name: string; degraded: boolean } {
  return { name: active.name, degraded: Boolean(active.degraded) };
}
