import { describe, expect, it } from "vitest";
import type { Garment } from "@styleme/schema";
import { pairAffinity, rankPairCandidates } from "../src";

/** b64 of raw little-endian float32, matching the persisted format. */
function enc(e: Float32Array): string {
  const bytes = new Uint8Array(e.buffer, e.byteOffset, e.byteLength);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]!);
  if (typeof btoa === "function") return btoa(bin);
  return Buffer.from(bytes).toString("base64");
}

function garment(
  id: string,
  slot: Garment["attrs"]["slot"],
  embedding?: string,
  color: Garment["attrs"]["colors"][number] = "black",
): Garment {
  return {
    id,
    attrs: {
      slot,
      colors: [color],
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
    ...(embedding ? { embedding } : {}),
  };
}

const dim = 512;
const a = new Float32Array(dim).map((_, i) => Math.sin(i * 0.1));
const aClose = new Float32Array(dim).map((_, i) => Math.sin(i * 0.1) * 0.95 + 0.01);
const bFar = new Float32Array(dim).map((_, i) => Math.cos(i * 0.7) * -1);
const cFar = new Float32Array(dim).map((_, i) => Math.sin(i * 1.7 + 1));

describe("T-169 pairs-well-with ranking", () => {
  it("ranks by the pair head, not slot compatibility", () => {
    const base = garment("base", "top", enc(a));
    // Close candidate shares the base's slot; far candidate is slot-compatible.
    const closeSameSlot = garment("close-top", "top", enc(aClose));
    const farOtherSlot = garment("far-bottom", "bottom", enc(bFar), "white");
    const ranked = rankPairCandidates(base, [farOtherSlot, closeSameSlot], 3);
    expect(ranked.map((r) => r.garment.id)).toEqual(["close-top", "far-bottom"]);
    expect(ranked[0]!.probability).toBeGreaterThan(ranked[1]!.probability);
  });

  it("is symmetric: A pairs with B equals B pairs with A", () => {
    const ab = pairAffinity(a, aClose);
    const ba = pairAffinity(aClose, a);
    expect(ab).toBeCloseTo(ba, 12);
    const rankedAb = rankPairCandidates(garment("a", "top", enc(a)), [garment("b", "bottom", enc(aClose))]);
    const rankedBa = rankPairCandidates(garment("b", "bottom", enc(aClose)), [garment("a", "top", enc(a))]);
    expect(rankedAb[0]!.probability).toBeCloseTo(rankedBa[0]!.probability, 12);
  });

  it("returns top-3 sorted, excludes itself and unembedded candidates", () => {
    const base = garment("base", "top", enc(a));
    const candidates = [
      garment("c1", "bottom", enc(aClose)),
      garment("c2", "shoes", enc(bFar)),
      garment("c3", "accessory", enc(cFar)),
      garment("c4", "outerwear", enc(new Float32Array(dim).fill(0.25))),
      garment("no-emb", "bottom"),
      garment("bad-emb", "bottom", "not-base64!!!"),
    ];
    const ranked = rankPairCandidates(base, [base, ...candidates], 3);
    expect(ranked).toHaveLength(3);
    expect(ranked.map((r) => r.garment.id)).not.toContain("base");
    expect(ranked.map((r) => r.garment.id)).not.toContain("no-emb");
    expect(ranked.map((r) => r.garment.id)).not.toContain("bad-emb");
    for (let i = 1; i < ranked.length; i++) {
      expect(ranked[i - 1]!.probability).toBeGreaterThanOrEqual(ranked[i]!.probability);
    }
    for (const r of ranked) {
      expect(r.probability).toBeGreaterThanOrEqual(0);
      expect(r.probability).toBeLessThanOrEqual(1);
    }
  });

  it("skips retired candidates (T-178)", () => {
    const base = garment("base", "top", enc(a));
    const retired = { ...garment("retired", "bottom", enc(aClose)), status: "retired" as const };
    const live = garment("live", "bottom", enc(bFar));
    const ranked = rankPairCandidates(base, [retired, live], 3);
    expect(ranked.map((r) => r.garment.id)).toEqual(["live"]);
  });

  it("is silent without data (base missing/corrupt embedding or no embedded candidates)", () => {
    const base = garment("base", "top", enc(a));
    expect(rankPairCandidates(garment("no-base-emb", "top"), [base])).toEqual([]);
    expect(rankPairCandidates(garment("bad-base-emb", "top", "nope"), [base])).toEqual([]);
    expect(rankPairCandidates(base, [garment("no-emb", "bottom")])).toEqual([]);
  });
});
