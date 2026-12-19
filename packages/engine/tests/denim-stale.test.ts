/**
 * T-159 — T-153 stale-wash hazard.
 *
 * attrs.denim (the wash band) is only measured while the fabric head says
 * denim (tagger same-gate policy), but a user fabric-class correction or a
 * re-scan can leave the wash band on a non-denim item. The weather/heat rule
 * must gate on the class, and the correction paths must void the stale read.
 */
import { describe, expect, it } from "vitest";
import { emptyPreference } from "@styleme/schema";
import type { Garment, GarmentAttrs } from "@styleme/schema";
import { applyCorrections } from "@styleme/schema/corrections";
import { weatherRule } from "../src/rules";
import type { RuleCtx } from "../src/rules";
import { makeContext } from "./helpers";

function item(id: string, over: Partial<GarmentAttrs>): Garment {
  return {
    id,
    attrs: {
      slot: "bottom",
      colors: ["white"],
      pattern: "solid",
      fit: "regular",
      formality: 2,
      season: "all",
      material: "heavy",
      ...over,
    } as GarmentAttrs,
    status: "available",
    photoRef: "",
    addedAt: 0,
    lastWornAt: null,
    corrections: [],
  };
}

const rc: RuleCtx = {
  context: makeContext({ occasion: "beach", tempC: 32 }),
  prefs: emptyPreference(),
  wardrobeHasNeutral: true,
};

const WASH_NOTE = "light-wash denim for the heat";

describe("T-159 — stale attrs.denim must not drive the heat read", () => {
  it("stale light wash on a user-corrected cotton item: no note, no score shift", () => {
    const stale = item("stale", {
      fabric: { class: "cotton", confidence: 1 },
      denim: { wash: "light" },
    });
    const baseline = item("stale", {
      fabric: { class: "cotton", confidence: 1 },
    });
    const resStale = weatherRule([stale], rc);
    const resBase = weatherRule([baseline], rc);
    expect(resStale.text).not.toContain(WASH_NOTE);
    // the stale wash must not move the score at all
    expect(resStale.score).toBe(resBase.score);
  });

  it("live light wash on a real denim item: T-153 behavior kept", () => {
    const denim = item("denim", {
      fabric: { class: "denim", confidence: 0.8 },
      denim: { wash: "light" },
    });
    expect(weatherRule([denim], rc).text).toContain(WASH_NOTE);
  });

  it("light wash below the fabric-confidence floor: no note (T-153 floor kept)", () => {
    const low = item("low", {
      fabric: { class: "denim", confidence: 0.4 },
      denim: { wash: "light" },
    });
    expect(weatherRule([low], rc).text).not.toContain(WASH_NOTE);
  });

  it("dark wash on a real denim item: never the note (T-153, no double-count)", () => {
    const dark = item("dark", {
      fabric: { class: "denim", confidence: 0.8 },
      denim: { wash: "dark" },
    });
    expect(weatherRule([dark], rc).text).not.toContain(WASH_NOTE);
  });
});

describe("T-159 — corrections void the stale wash band", () => {
  const modelAttrs: GarmentAttrs = {
    slot: "bottom",
    colors: ["white"],
    pattern: "solid",
    fit: "regular",
    formality: 2,
    season: "all",
    material: "heavy",
    fabric: { class: "denim", confidence: 0.8 },
    denim: { wash: "light" },
  } as GarmentAttrs;

  it("fabric correction to a non-denim class deletes the wash band", () => {
    const out = applyCorrections(modelAttrs, [
      { field: "fabric", from: "denim", to: "cotton", at: 1 },
    ]);
    expect(out.fabric?.class).toBe("cotton");
    expect(out.fabric?.confidence).toBe(1);
    expect(out.denim).toBeUndefined();
  });

  it("fabric correction clearing fabric voids the wash band too", () => {
    const out = applyCorrections(modelAttrs, [
      { field: "fabric", from: "denim", to: "", at: 1 },
    ]);
    expect(out.fabric).toBeUndefined();
    expect(out.denim).toBeUndefined();
  });

  it("fabric correction to denim keeps the model-measured wash band", () => {
    const out = applyCorrections(
      { ...modelAttrs, fabric: { class: "cotton", confidence: 0.7 } },
      [{ field: "fabric", from: "cotton", to: "denim", at: 1 }],
    );
    expect(out.fabric?.class).toBe("denim");
    expect(out.denim).toEqual({ wash: "light" });
  });
});
