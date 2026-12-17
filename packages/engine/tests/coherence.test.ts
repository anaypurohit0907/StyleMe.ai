import { describe, expect, it } from "vitest";
import type { Garment } from "@styleme/schema";
import { pairCoherence, pairProbability } from "../src/coherence";

/** b64 of raw little-endian float32, matching the persisted format. */
function enc(e: Float32Array): string {
  const bytes = new Uint8Array(e.buffer, e.byteOffset, e.byteLength);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]!);
  // btoa in vitest node: Buffer fallback
  if (typeof btoa === "function") return btoa(bin);
  return Buffer.from(bytes).toString("base64");
}

function garment(id: string, embedding?: Float32Array): Garment {
  return {
    id,
    attrs: {
      slot: "top",
      colors: ["black"],
      pattern: "solid",
      fit: "regular",
      formality: 2,
      season: "all",
      material: "medium",
    },
    status: "available",
    photoRef: "",
    addedAt: 0,
    lastWornAt: null,
    corrections: [],
    ...(embedding ? { embedding: enc(embedding) } : {}),
  };
}

/** Two "close" vectors vs "far" — co-worn-like vs random-like pairs. */
const dim = 512;
const a = new Float32Array(dim).map((_, i) => Math.sin(i * 0.1));
const a2 = new Float32Array(dim).map((_, i) => Math.sin(i * 0.1) * 0.95 + 0.01); // close to a
const b = new Float32Array(dim).map((_, i) => Math.cos(i * 0.7) * -1);

describe("T-095 pair coherence", () => {
  it("pairProbability separates close pairs from random pairs", () => {
    const close = pairProbability(a, a2);
    const far = pairProbability(a, b);
    // The head was trained on real embeddings; synthetic geometry is only
    // directionally meaningful — require ordering, not absolutes.
    expect(close).toBeGreaterThan(far);
  });

  it("is silent without embeddings (backward compat)", () => {
    const res = pairCoherence([garment("t1"), garment("t2"), garment("t3")]);
    expect(res.score).toBe(0);
    expect(res.text).toBeUndefined();
  });

  it("is silent when only one garment is embedded", () => {
    const res = pairCoherence([garment("t1", a), garment("t2")]);
    expect(res.score).toBe(0);
  });

  it("scores an embedded outfit and is finite", () => {
    const res = pairCoherence([garment("t1", a), garment("t2", a2), garment("t3", b)]);
    expect(Number.isFinite(res.score)).toBe(true);
    expect(res.score).toBeGreaterThan(0);
  });

  it("tolerates corrupt/odd embedding strings", () => {
    const bad = { ...garment("t1", a), embedding: "not-base64!!!" };
    const res = pairCoherence([bad, garment("t2", a2)]);
    expect(res.score).toBe(0);
  });
});
