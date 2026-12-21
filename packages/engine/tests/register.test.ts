import { describe, expect, it } from "vitest";
import type { Garment } from "@styleme/schema";
import { occasionTastePenalty } from "../src/rules";
import {
  REGISTER_MIN_PROB,
  outfitEmbedding,
  registerPenalty,
  registerPenaltyFromRead,
  styleRegister,
  type StyleRegisterRead,
} from "../src/register";
import { REGISTER_CLASSES, REGISTER_HEAD_W } from "../src/register-head-weights";
import { TUNABLES } from "../src/tunables";

/**
 * T-160 (D1): style-register head + (register × occasion) consumer.
 * Contract: silent without embeddings (legacy byte-identical); confidence-
 * weighted soft penalty only, never a gate; corrupt embeddings tolerated.
 */

/** b64 of raw little-endian float32, matching the persisted format. */
function enc(e: Float32Array): string {
  const bytes = new Uint8Array(e.buffer, e.byteOffset, e.byteLength);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]!);
  if (typeof btoa === "function") return btoa(bin);
  return Buffer.from(bytes).toString("base64");
}

function garment(id: string, slot: Garment["attrs"]["slot"], embedding?: Float32Array): Garment {
  return {
    id,
    attrs: {
      slot,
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

/** Embedding pointed straight at a class's weight row -> high prob for it. */
function classDirection(cls: string): Float32Array {
  const ci = REGISTER_CLASSES.indexOf(cls as (typeof REGISTER_CLASSES)[number]);
  expect(ci).toBeGreaterThanOrEqual(0);
  const w = REGISTER_HEAD_W[ci]!;
  let norm = 0;
  for (let i = 0; i < w.length; i++) norm += (w[i] ?? 0) ** 2;
  norm = Math.sqrt(norm) || 1;
  const e = new Float32Array(512);
  for (let i = 0; i < 512; i++) e[i] = (w[i] ?? 0) / norm;
  return e;
}

function fakeRead(top: string, prob: number): StyleRegisterRead {
  const probs = {} as StyleRegisterRead["probs"];
  for (const c of REGISTER_CLASSES) probs[c] = c === top ? prob : 0.01;
  return { top: top as StyleRegisterRead["top"], confidence: prob, probs };
}

describe("T-160 style register", () => {
  it("silent without embeddings: no read, zero penalty, identical taste score", () => {
    const items = [garment("t", "top"), garment("b", "bottom"), garment("s", "shoes")];
    expect(outfitEmbedding(items)).toBeNull();
    expect(styleRegister(items)).toBeNull();
    expect(registerPenalty(items, "office").penalty).toBe(0);
    expect(occasionTastePenalty(items, "office").notes).not.toContain("athleisure reads too casual here");
  });

  it("tolerates corrupt / wrong-length embedding strings", () => {
    const bad = { ...garment("t", "top"), embedding: "not-base64!!!" };
    const short = { ...garment("b", "bottom"), embedding: enc(new Float32Array(16)) };
    expect(outfitEmbedding([bad, short])).toBeNull();
  });

  it("pools item embeddings as L2-normalized mean", () => {
    const e = new Float32Array(512);
    e[0] = 3;
    e[1] = 4;
    const one = outfitEmbedding([garment("a", "top", e)]);
    expect(one).not.toBeNull();
    expect(one![0]).toBeCloseTo(0.6, 5);
    expect(one![1]).toBeCloseTo(0.8, 5);
    // Two identical embeddings -> same unit vector.
    const two = outfitEmbedding([garment("a", "top", e), garment("b", "bottom", e)]);
    expect(two![0]).toBeCloseTo(0.6, 5);
    expect(two![1]).toBeCloseTo(0.8, 5);
  });

  it("returns a finite 7-class read with probs in (0,1)", () => {
    const items = [garment("t", "top", classDirection("workwear")), garment("b", "bottom", classDirection("workwear"))];
    const read = styleRegister(items);
    expect(read).not.toBeNull();
    expect(read!.confidence).toBeGreaterThan(0.5);
    expect(read!.confidence).toBeLessThanOrEqual(1);
    for (const c of REGISTER_CLASSES) {
      expect(read!.probs[c]).toBeGreaterThan(0);
      expect(read!.probs[c]).toBeLessThan(1);
    }
  });

  it("confidence gate: below REGISTER_MIN_PROB no penalty", () => {
    const low = fakeRead("athleisure", REGISTER_MIN_PROB - 0.01);
    expect(registerPenaltyFromRead(low, "office").penalty).toBe(0);
    const high = fakeRead("athleisure", 0.9);
    expect(registerPenaltyFromRead(high, "office").penalty).toBeGreaterThan(0);
  });

  it("matrix: office penalizes athleisure/street, gym/beach penalize evening, neutral cells stay 0", () => {
    const p = (cls: string, occ: Parameters<typeof registerPenaltyFromRead>[1]) =>
      registerPenaltyFromRead(fakeRead(cls, 0.95), occ);
    expect(p("athleisure", "office").penalty).toBeGreaterThan(0);
    expect(p("athleisure", "office").note).toContain("athleisure");
    expect(p("street", "office").penalty).toBeGreaterThan(0);
    expect(p("workwear", "office").penalty).toBe(0);
    expect(p("evening", "gym").penalty).toBeGreaterThan(0);
    expect(p("evening", "beach").penalty).toBeGreaterThan(0);
    expect(p("athleisure", "gym").penalty).toBe(0);
    expect(p("minimal", "party").penalty).toBe(0);
  });

  it("penalty scales with probability and TUNABLES.registerScale", () => {
    const hi = registerPenaltyFromRead(fakeRead("athleisure", 0.95), "office");
    const lo = registerPenaltyFromRead(fakeRead("athleisure", 0.55), "office");
    expect(hi.penalty).toBeGreaterThan(lo.penalty);
    const orig = TUNABLES.registerScale;
    try {
      TUNABLES.registerScale = 0;
      expect(registerPenaltyFromRead(fakeRead("athleisure", 0.95), "office").penalty).toBe(0);
    } finally {
      TUNABLES.registerScale = orig;
    }
  });

  it("occasionTastePenalty is untouched by embeddings (register is a separate soft adjustment)", () => {
    const plain = [garment("t", "top"), garment("b", "bottom"), garment("s", "shoes")];
    const ath = classDirection("athleisure");
    const embedded = [
      garment("t", "top", ath),
      garment("b", "bottom", ath),
      garment("s", "shoes", ath),
    ];
    expect(occasionTastePenalty(embedded, "office")).toEqual(occasionTastePenalty(plain, "office"));
  });

  it("end-to-end: recommend() surfaces a negative register reason on embedded wardrobes only", async () => {
    const { recommend } = await import("../src/index");
    const { emptyPreference } = await import("@styleme/schema");
    const ath = classDirection("athleisure");
    const mk = (id: string, slot: Garment["attrs"]["slot"], e?: Float32Array): Garment => ({
      ...garment(id, slot, e),
      attrs: { ...garment(id, slot, e).attrs, formality: 3 },
    });
    const wardrobe = [
      mk("t", "top", ath),
      mk("b", "bottom", ath),
      mk("s", "shoes", ath),
    ];
    const ctx = {
      occasion: "office" as const,
      mood: "none" as const,
      now: Date.UTC(2026, 11, 21),
      weather: { tempC: 20, isRaining: false },
    };
    const res = recommend({ userId: "register-e2e", wardrobe, context: ctx, prefs: emptyPreference() });
    expect(res.outfits.length).toBeGreaterThan(0);
    const read = styleRegister(wardrobe)!;
    const expected = registerPenaltyFromRead(read, "office");
    expect(expected.penalty).toBeGreaterThan(0);
    const withReason = res.outfits.filter((o) => o.reasons.some((r) => r.rule === "register"));
    expect(withReason.length).toBeGreaterThan(0);
    const reason = withReason[0]!.reasons.find((r) => r.rule === "register")!;
    expect(reason.score).toBeLessThan(0);
    expect(reason.text).toContain(expected.register!);
    // Bare wardrobe (no embeddings): no register reason anywhere.
    const bare = wardrobe.map((g) => ({ ...g, embedding: undefined }));
    const res2 = recommend({ userId: "register-e2e-bare", wardrobe: bare, context: ctx, prefs: emptyPreference() });
    expect(res2.outfits.every((o) => !o.reasons.some((r) => r.rule === "register"))).toBe(true);
  });
});
