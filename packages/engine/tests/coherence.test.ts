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

  it("end-to-end: recommend() surfaces the coherence reason on embedded wardrobes", async () => {
    const { recommend } = await import("../src/index");
    // Two tops with near-identical embeddings + one bottom close to both —
    // a "coherent" mini-wardrobe. The reason line must appear (score ≥0.05
    // after centering ⇒ mean pair P ≥ 0.625).
    const mk = (id: string, slot: "top" | "bottom", e: Float32Array) => ({
      ...garment(id, e),
      attrs: { ...garment(id).attrs, slot },
    });
    const wardrobe = [
      mk("t1", "top", a),
      mk("t2", "top", a2),
      mk("b1", "bottom", a2),
      mk("b2", "bottom", a),
      { ...garment("s1"), attrs: { ...garment("s1").attrs, slot: "shoes" } },
    ];
    const { emptyPreference } = await import("@styleme/schema");
    const res = recommend({
      userId: "coherence-e2e",
      wardrobe,
      context: { occasion: "casual", mood: "none", now: Date.UTC(2026, 11, 17), weather: { tempC: 18, isRaining: false } },
      prefs: emptyPreference(),
    });
    expect(res.outfits.length).toBeGreaterThan(0);
    const withReason = res.outfits.filter((o) => o.reasons.some((r) => r.rule === "coherence"));
    expect(withReason.length).toBeGreaterThan(0);
    // Identical wardrobe without embeddings: NO coherence reason anywhere.
    const bare = wardrobe.map((g) => ({ ...g, embedding: undefined }));
    const res2 = recommend({
      userId: "coherence-e2e-bare",
      wardrobe: bare,
      context: { occasion: "casual", mood: "none", now: Date.UTC(2026, 11, 17), weather: { tempC: 18, isRaining: false } },
      prefs: emptyPreference(),
    });
    expect(res2.outfits.every((o) => !o.reasons.some((r) => r.rule === "coherence"))).toBe(true);
  });
});
