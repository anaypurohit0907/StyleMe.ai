import { describe, expect, it } from "vitest";
import { emptyPreference, type Garment, type GarmentAttrs } from "@styleme/schema";
import { recommend, tasteCompatible } from "../src";
import { weatherRule } from "../src/rules";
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
    addedAt: Date.UTC(2026, 11, 1),
  };
}

const COTTON = { fabric: { class: "cotton" as const, confidence: 0.9 } };
const WOOL = { fabric: { class: "wool" as const, confidence: 0.9 } };
const LEATHER = { fabric: { class: "leather" as const, confidence: 0.9 } };

/**
 * T-335 — batch-09 F-U5: sparse row 71 office 26° rain — white blouse +
 * black trousers + tan sandals was clean (T-298 softens ≥24° hot rain to
 * 0.15, below the taste gate). Office-family open shoes in rain now fail
 * preferred even hot; casual/beach keep hot-rain softness; dry office
 * sandals untouched.
 */
describe("T-335 F-U5 office rain sandals", () => {
  // Row 71 sparse probe carries no fabric reads — keep it fabric-less so
  // T-226 heat-fabric isn't the variable.
  const blouse = g("t", "top", ["white"], 4, { subtype: "blouse" });
  const trousers = g("b", "bottom", ["black"], 4, { subtype: "trousers", fit: "tailored" });
  const sandals = g("s", "shoes", ["tan"], 2, { subtype: "sandals" });
  const row71 = [blouse, trousers, sandals];
  const casualTee = g("ct", "top", ["white"], 2, { subtype: "t-shirt", ...COTTON });
  const casualJeans = g("cb", "bottom", ["blue"], 2, { subtype: "jeans", ...COTTON });

  it("row 71 shape: office 26° rain sandals fail preferred", () => {
    expect(tasteCompatible(row71, "office", 26, true)).toBe(false);
  });

  it("weatherRule: office open-shoe rain penalty floored at 0.45; note 'open shoes' once", () => {
    const office = weatherRule(row71, {
      context: makeContext({ occasion: "office", tempC: 26, isRaining: true }),
    } as never);
    const casual = weatherRule([casualTee, casualJeans, sandals], {
      context: makeContext({ occasion: "casual", tempC: 26, isRaining: true }),
    } as never);
    expect(office.text.toLowerCase()).toContain("open shoes");
    expect(office.score).toBeLessThan(casual.score);
    expect((office.text.toLowerCase().match(/\brain\b/g) ?? []).length).toBe(1);
  });

  it("T-350 supersedes the hot-rain softness: casual/beach rain sandals now FAIL preferred at any temp (was: T-298/T-335 kept them clean ≥24°); DRY casual/beach sandals stay clean", () => {
    expect(tasteCompatible([casualTee, casualJeans, sandals], "casual", 26, true)).toBe(false);
    expect(tasteCompatible([casualTee, casualJeans, sandals], "beach", 28, true)).toBe(false);
    expect(tasteCompatible([casualTee, casualJeans, sandals], "casual", 26, false)).toBe(true);
    expect(tasteCompatible([casualTee, casualJeans, sandals], "beach", 28, false)).toBe(true);
  });

  it("dry office sandals unaffected; cool-rain office still gated (cold weight)", () => {
    expect(tasteCompatible(row71, "office", 26, false)).toBe(true);
    expect(tasteCompatible(row71, "office", 12, true)).toBe(false);
  });

  it("sparse row-71 wardrobe falls back to least-bad with the open-shoes note", () => {
    const res = recommend({
      userId: "u1",
      wardrobe: row71,
      context: makeContext({ occasion: "office", tempC: 26, isRaining: true }),
      prefs: emptyPreference(),
    });
    expect(res.outfits.length).toBeGreaterThan(0);
    expect(res.meta.leastBadFallback).toBe(true);
    const text = res.outfits[0]!.reasons.map((r) => r.text).join(" ");
    expect(text.toLowerCase()).toContain("open shoes");
  });
});
