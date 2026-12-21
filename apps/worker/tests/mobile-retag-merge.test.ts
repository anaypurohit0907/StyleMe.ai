import { describe, expect, it } from "vitest";
import type { Garment, GarmentAttrs } from "@styleme/schema";
import { mergeRetag, preserveDerivedAttrs } from "../../mobile/src/lib/retag-merge";

/**
 * T-182 regression: a re-read (tagger.tag) does not compute silhouette or
 * statement, so preserveDerivedAttrs must carry the existing derived fields
 * forward instead of blanking them on backfill/re-read.
 */
describe("T-182 retag derived-field preservation", () => {
  const base: GarmentAttrs = {
    slot: "accessory",
    colors: ["gold"],
    pattern: "solid",
    fit: "regular",
    formality: 2,
    season: "all",
    material: "medium",
  };

  it("carries silhouette and statement forward when the fresh read lacks them", () => {
    const old: GarmentAttrs = {
      ...base,
      silhouette: { fill: 0.4, aspect: 1.2, waistAt: null, widths: [1, 1, 1], coverage: 0.2 },
      statement: 0.62,
    };
    const fresh: GarmentAttrs = { ...base, colors: ["silver"] };
    const out = preserveDerivedAttrs(fresh, old);
    expect(out.silhouette).toEqual(old.silhouette);
    expect(out.statement).toBe(0.62);
    expect(out.colors).toEqual(["silver"]);
  });

  it("fresh derived fields win when the tagger provided them", () => {
    const old: GarmentAttrs = {
      ...base,
      silhouette: { fill: 0.4, aspect: 1.2, waistAt: null, widths: [1, 1, 1], coverage: 0.2 },
      statement: 0.62,
    };
    const freshSil = { fill: 0.7, aspect: 2.1, waistAt: 0.5, widths: [1, 0.8, 1] as [number, number, number], coverage: 0.3 };
    const out = preserveDerivedAttrs({ ...base, silhouette: freshSil, statement: 0.2 }, old);
    expect(out.silhouette).toEqual(freshSil);
    expect(out.statement).toBe(0.2);
  });

  it("does not invent fields when neither side has them", () => {
    const out = preserveDerivedAttrs({ ...base }, { ...base });
    expect(out.silhouette).toBeUndefined();
    expect(out.statement).toBeUndefined();
  });

  it('T-190 mergeRetag preserves foreground edits/status from current row', () => {
    const current: Garment = {
      id: 'g1',
      attrs: { ...base, nickname: 'favorite', silhouette: { fill: 0.4, aspect: 1.2, waistAt: null, widths: [1, 1, 1], coverage: 0.2 }, statement: 0.4 },
      status: 'in_use',
      photoRef: 'local://new-photo',
      addedAt: 5,
      lastWornAt: 99,
      corrections: [{ field: 'slot', from: 'top', to: 'accessory', at: 7 }],
      embedding: 'old-emb',
    };
    const next = mergeRetag(current, { ...base, colors: ['silver'] }, 'new-emb');
    expect(next.status).toBe('in_use');
    expect(next.lastWornAt).toBe(99);
    expect(next.photoRef).toBe('local://new-photo');
    expect(next.corrections).toEqual(current.corrections);
    expect(next.embedding).toBe('new-emb');
    expect(next.attrs.colors).toEqual(['silver']);
    expect(next.attrs.silhouette).toEqual(current.attrs.silhouette);
    expect(next.attrs.statement).toBe(0.4);
    // T-190 review: nickname carried even without a nickname correction.
    expect(next.attrs.nickname).toBe('favorite');
    // Latest correction re-applied over the fresh model read.
    expect(next.attrs.slot).toBe('accessory');
  });
});
