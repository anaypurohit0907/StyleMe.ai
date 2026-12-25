import { describe, expect, it } from "vitest";
import { emptyPreference, type Garment, type GarmentAttrs, type Occasion } from "@styleme/schema";
import { recommend } from "../src";
import { hardLeastBadBan } from "../src/rules";

function item(id: string, over: Partial<GarmentAttrs>): Garment {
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
      ...over,
    } as GarmentAttrs,
    status: "available",
    photoRef: "",
    addedAt: 0,
    lastWornAt: null,
    corrections: [],
  };
}

const pinkGreenSparse = [
  item("t", { slot: "top", colors: ["pink"], formality: 2, subtype: "t-shirt" }),
  item("b", { slot: "bottom", colors: ["green"], formality: 2, subtype: "shorts" }),
  item("s", { slot: "shoes", colors: ["white"], formality: 2, subtype: "sneakers" }),
];

// Batch-11 row 88 shape: funeral 26° least-bad sparse probe.
const funeralRow88 = [
  item("ft", { slot: "top", colors: ["pink"], formality: 3, subtype: "blouse", fit: "relaxed", fabric: { class: "chiffon", confidence: 0.9 } }),
  item("fb", { slot: "bottom", colors: ["green"], formality: 3, subtype: "skirt", fabric: { class: "silk", confidence: 0.9 } }),
  item("fs", { slot: "shoes", colors: ["tan"], formality: 2, subtype: "sandals", fabric: { class: "leather", confidence: 0.9 } }),
];

function rec(wardrobe: Garment[], occasion: Occasion, tempC: number, rain = false) {
  return recommend({
    userId: "t351-probe",
    wardrobe,
    context: {
      occasion,
      mood: "none",
      weather: { tempC, isRaining: rain },
      now: Date.UTC(2026, 11, 25),
    },
    prefs: emptyPreference(),
    topK: 3,
  });
}

/**
 * T-351 — Anay F-W4: pink+green loud complementary clash is a hard ban in
 * the least-bad pass (never emit a clashing fallback; T-102 F-B1 precedent).
 * Clears batch-11 #88 (funeral), batch-09-regen #83 (concert), batch-08 #65
 * (photoshoot), batch-07 pink+green rows (casual/travel).
 */
describe("T-351 F-W4 pink+green least-bad hard gate", () => {
  it("hardLeastBadBan detects pink+green only", () => {
    expect(hardLeastBadBan(funeralRow88)).toBe(true);
    expect(hardLeastBadBan([item("t", { slot: "top", colors: ["pink"] }), item("b", { slot: "bottom", colors: ["green"] }), item("s", { slot: "shoes", colors: ["white"] })])).toBe(true);
    expect(hardLeastBadBan([item("t", { slot: "top", colors: ["pink"] }), item("b", { slot: "bottom", colors: ["navy"] }), item("s", { slot: "shoes", colors: ["white"] })])).toBe(false);
  });

  it("batch-11 row 88 (funeral 26° pink floral chiffon + green silk skirt) is never emitted", () => {
    expect(rec(funeralRow88, "funeral", 26).outfits.length).toBe(0);
  });

  it("batch-09-regen #83 (concert 19° rain) and batch-08 #65 (photoshoot 21°) sparse pink+green never emitted", () => {
    expect(rec(pinkGreenSparse, "concert", 19, true).outfits.length).toBe(0);
    const photoshoot = [
      item("t", { slot: "top", colors: ["pink"], formality: 3, subtype: "blouse" }),
      item("b", { slot: "bottom", colors: ["green"], formality: 3, subtype: "skirt" }),
      item("s", { slot: "shoes", colors: ["white"], formality: 2, subtype: "sneakers" }),
    ];
    expect(rec(photoshoot, "photoshoot", 21).outfits.length).toBe(0);
  });

  it("casual/travel sparse pink+green never emitted", () => {
    expect(rec(pinkGreenSparse, "casual", 18).outfits.length).toBe(0);
    expect(rec(pinkGreenSparse, "travel", 15).outfits.length).toBe(0);
  });

  it("coherent alternative is still returned when pink+green pair is present in the wardrobe", () => {
    const wardrobe = [
      ...pinkGreenSparse,
      item("ct", { slot: "top", colors: ["black"], formality: 2, subtype: "t-shirt" }),
      item("cb", { slot: "bottom", colors: ["blue"], formality: 2, subtype: "jeans" }),
    ];
    const res = rec(wardrobe, "concert", 19, true);
    expect(res.outfits.length).toBeGreaterThan(0);
    expect(res.outfits.some((o) => o.garmentIds.includes("t") && o.garmentIds.includes("b"))).toBe(false);
  });

  it("normal/preferred pass party color-play exception stays intact (pink+green allowed at party)", () => {
    const party = [
      item("t", { slot: "top", colors: ["pink"], formality: 3, subtype: "blouse" }),
      item("b", { slot: "bottom", colors: ["green"], formality: 3, subtype: "skirt" }),
      item("s", { slot: "shoes", colors: ["black"], formality: 4, subtype: "heels" }),
    ];
    const res = rec(party, "party", 20);
    expect(res.outfits.some((o) => o.garmentIds.includes("t") && o.garmentIds.includes("b"))).toBe(true);
  });
});
