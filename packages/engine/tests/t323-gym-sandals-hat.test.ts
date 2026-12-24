import { describe, expect, it } from "vitest";
import { emptyPreference, type Garment, type GarmentAttrs } from "@styleme/schema";
import { recommend, tasteCompatible } from "../src";
import { occasionTastePenalty } from "../src/rules";
import { makeContext } from "./helpers";

function g(
  id: string,
  slot: GarmentAttrs["slot"],
  colors: GarmentAttrs["colors"],
  formality: number,
  over: Partial<GarmentAttrs> = {},
): Garment {
  return {
    id,
    attrs: {
      slot,
      colors,
      pattern: "solid",
      fit: "regular",
      formality,
      season: "all",
      material: "medium",
      ...over,
    },
    status: "available",
    photoRef: `local://${id}`,
    addedAt: Date.UTC(2026, 10, 1),
  };
}

const COTTON = { fabric: { class: "cotton" as const, confidence: 0.9 } };
const LINEN = { fabric: { class: "linen" as const, confidence: 0.9 } };
const LEATHER = { fabric: { class: "leather" as const, confidence: 0.9 } };

/**
 * T-323 — batch-08 F-T2 gym sandals + sun hat.
 * Row 54 gym 22°: teal cotton t-shirt + cream linen shorts + tan leather
 * sandals + cream cotton hat → clean. Sandals/hats fail preferred pool with
 * honest notes; sneakers + tee + shorts stay clean.
 */
describe("T-323 F-T2 gym sandals + sun hat", () => {
  const tee = g("t", "top", ["teal"], 2, { subtype: "t-shirt", ...COTTON });
  const shorts = g("b", "bottom", ["cream"], 2, { subtype: "shorts", ...LINEN });
  const sandals = g("s", "shoes", ["tan"], 2, { subtype: "sandals", ...LEATHER });
  const sneakers = g("sn", "shoes", ["white"], 2, { subtype: "sneakers", ...COTTON });
  const hat = g("h", "accessory", ["cream"], 2, { subtype: "hat", ...COTTON });
  const row54 = [tee, shorts, sandals, hat];

  it("row 54 shape fails clean gym and carries both notes", () => {
    expect(tasteCompatible(row54, "gym", 22)).toBe(false);
    const pen = occasionTastePenalty(row54, "gym", 22);
    expect(pen.notes).toContain("not gym footwear");
    expect(pen.notes).toContain("leave the hat at home");
    expect(pen.penalty).toBeGreaterThanOrEqual(2.4);
  });

  it("sneakers + tee + shorts stays clean", () => {
    expect(tasteCompatible([tee, shorts, sneakers], "gym", 22)).toBe(true);
    expect(occasionTastePenalty([tee, shorts, sneakers], "gym", 22).notes).toEqual([]);
  });

  it("sandals alone fail with 'not gym footwear'; hat alone fails with 'leave the hat at home'", () => {
    expect(tasteCompatible([tee, shorts, sandals], "gym", 22)).toBe(false);
    expect(occasionTastePenalty([tee, shorts, sandals], "gym", 22).notes).toEqual(["not gym footwear"]);
    expect(tasteCompatible([tee, shorts, sneakers, hat], "gym", 22)).toBe(false);
    expect(occasionTastePenalty([tee, shorts, sneakers, hat], "gym", 22).notes).toEqual(["leave the hat at home"]);
  });

  it("cap subtype also gated; legacy subtype-less shoes/accessory no-op", () => {
    const cap = g("c", "accessory", ["black"], 2, { subtype: "cap" });
    expect(tasteCompatible([tee, shorts, sneakers, cap], "gym", 22)).toBe(false);
    const legacyShoes = g("ls", "shoes", ["white"], 2);
    const legacyAcc = g("la", "accessory", ["black"], 2);
    expect(tasteCompatible([tee, shorts, legacyShoes, legacyAcc], "gym", 22)).toBe(true);
  });

  it("beach keeps sandals + hat clean (gym-scoped)", () => {
    const beachTop = g("bt", "top", ["white"], 2, { subtype: "t-shirt", ...COTTON });
    const beachBottom = g("bb", "bottom", ["blue"], 2, { subtype: "shorts", ...COTTON });
    expect(tasteCompatible([beachTop, beachBottom, sandals, hat], "beach", 26)).toBe(true);
  });

  it("sparse row-54 wardrobe falls back to least-bad with the notes", () => {
    const res = recommend({
      userId: "u1",
      wardrobe: row54,
      context: makeContext({ occasion: "gym", tempC: 22 }),
      prefs: emptyPreference(),
    });
    expect(res.outfits.length).toBeGreaterThan(0);
    expect(res.meta.leastBadFallback).toBe(true);
    const text = res.outfits[0]!.reasons.map((r) => r.text).join(" ");
    expect(text).toContain("not gym footwear");
  });
});
