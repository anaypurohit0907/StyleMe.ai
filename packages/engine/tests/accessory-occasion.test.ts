import { describe, expect, it } from "vitest";
import { emptyPreference } from "@styleme/schema";
import type { Garment, GarmentAttrs, Occasion, Slot } from "@styleme/schema";
import { recommend } from "../src";
import { accessoryOccasionAllowed } from "../src/rules";
import { makeContext } from "./helpers";

function g(id: string, slot: Slot, colors: GarmentAttrs["colors"], formality: GarmentAttrs["formality"], subtype?: string): Garment {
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
      ...(subtype ? { subtype } : {}),
    },
    status: "available",
    photoRef: `local://${id}`,
    addedAt: 0,
    lastWornAt: null,
    corrections: [],
  };
}

describe("T-242 T-229 F-P6 — indoor sun-hat block", () => {
  it("blocks hat/cap accessory subtypes on office/date/party families only", () => {
    const hat = g("a", "accessory", ["cream"], 2, "hat");
    const sunHat = g("a", "accessory", ["cream"], 2, "sun hat");
    const bucket = g("a", "accessory", ["cream"], 2, "bucket hat");
    const cap = g("a", "accessory", ["cream"], 2, "baseball cap");
    for (const acc of [hat, sunHat, bucket, cap]) {
      for (const o of ["office", "date", "party"] as Occasion[]) {
        expect(accessoryOccasionAllowed(acc, o), `${acc.attrs.subtype}@${o}`).toBe(false);
      }
      for (const o of ["beach", "gym", "casual", "errands"] as Occasion[]) {
        expect(accessoryOccasionAllowed(acc, o), `${acc.attrs.subtype}@${o}`).toBe(true);
      }
    }
  });

  it("keeps non-hat accessories, legacy subtype-less accessories, and non-accessory slots allowed", () => {
    for (const sub of ["belt", "bag", "scarf", "sunglasses"]) {
      expect(accessoryOccasionAllowed(g("a", "accessory", ["brown"], 3, sub), "office")).toBe(true);
    }
    expect(accessoryOccasionAllowed(g("a", "accessory", ["brown"], 3), "office")).toBe(true);
    expect(accessoryOccasionAllowed(g("t", "top", ["cream"], 3, "hat"), "office")).toBe(true);
  });

  it("recommend() does not attach the hat at office/date/party but keeps it at beach/gym", () => {
    const officeWardrobe = [
      g("d", "dress", ["pink"], 3, "dress"),
      g("s", "shoes", ["white"], 2, "sneakers"),
      g("hat", "accessory", ["cream"], 2, "hat"),
    ];
    for (const occasion of ["office", "date", "party"] as Occasion[]) {
      const res = recommend({
        userId: `hat-${occasion}`,
        wardrobe: officeWardrobe,
        context: makeContext({ occasion, tempC: occasion === "office" ? 30 : 22 }),
        prefs: emptyPreference(),
      });
      expect(res.outfits.length).toBeGreaterThan(0);
      for (const o of res.outfits) expect(o.garmentIds, `${occasion} attached hat`).not.toContain("hat");
    }
    const beachWardrobe = [
      g("t", "top", ["white"], 2, "t-shirt"),
      g("b", "bottom", ["navy"], 2, "shorts"),
      g("s", "shoes", ["tan"], 2, "sandals"),
      g("hat", "accessory", ["cream"], 2, "hat"),
    ];
    for (const [occasion, tempC] of [["beach", 24], ["gym", 24]] as Array<[Occasion, number]>) {
      const res = recommend({
        userId: `hat-${occasion}`,
        wardrobe: beachWardrobe,
        context: makeContext({ occasion, tempC }),
        prefs: emptyPreference(),
      });
      expect(res.outfits.length).toBeGreaterThan(0);
      expect(res.outfits[0]!.garmentIds).toContain("hat");
    }
  });
});
