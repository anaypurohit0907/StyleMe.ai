import { describe, expect, it } from "vitest";
import type { Garment } from "@styleme/schema";
import {
  GARMENT_COLUMNS,
  GARMENT_UPSERT_SQL,
  garmentRowParams,
  rowToGarment,
  type GarmentRow,
} from "../../mobile/src/lib/garment-row";

/**
 * T-169 regression: the local SQLite garment row mapping must preserve the
 * 512-d MobileCLIP embedding on upsert/read/backup-restore. Before this fix
 * the local schema/upsert/read omitted `embedding`, so capture's embedding
 * was silently dropped and pair coherence + register head were silent.
 */
describe("T-169 local garment embedding persistence", () => {
  const garment: Garment = {
    id: "g1",
    attrs: {
      slot: "top",
      colors: ["black"],
      pattern: "solid",
      fit: "regular",
      formality: 3,
      season: "all",
      material: "medium",
    },
    status: "available",
    photoRef: "local://g1.png",
    originalRef: "local://g1-orig.png",
    embedding: "QUJDRA==",
    addedAt: 123,
    lastWornAt: 456,
    corrections: [{ field: "fit", from: "slim", to: "regular", at: 789 }],
  };

  it("SQL includes the embedding column and matching placeholder count", () => {
    expect(GARMENT_COLUMNS).toContain("embedding");
    expect(GARMENT_UPSERT_SQL).toContain("embedding = excluded.embedding");
    expect(GARMENT_UPSERT_SQL.match(/\?/g)).toHaveLength(9);
  });

  it("row params carry embedding at the column position and round-trip via rowToGarment", () => {
    const params = garmentRowParams(garment);
    expect(params).toHaveLength(9);
    // Column order: id, attrs, status, photo_ref, original_ref, embedding, added_at, last_worn_at, corrections
    expect(params[5]).toBe("QUJDRA==");
    const row: GarmentRow = {
      id: params[0],
      attrs: params[1],
      status: params[2] as GarmentRow["status"],
      photo_ref: params[3],
      original_ref: params[4],
      embedding: params[5],
      added_at: params[6],
      last_worn_at: params[7],
      corrections: params[8],
    };
    const back = rowToGarment(row);
    expect(back.embedding).toBe("QUJDRA==");
    expect(back.attrs).toEqual(garment.attrs);
    expect(back.photoRef).toBe(garment.photoRef);
    expect(back.originalRef).toBe(garment.originalRef);
    expect(back.corrections).toEqual(garment.corrections);
  });

  it("T-179 normalizes legacy empty colors on write and read", () => {
    const bad = {
      ...garment,
      attrs: { ...garment.attrs, colors: [] },
    } as unknown as Garment;
    const params = garmentRowParams(bad);
    expect(JSON.parse(params[1] as string).colors).toEqual(["black"]);
    const row: GarmentRow = {
      id: params[0],
      attrs: JSON.stringify({ ...garment.attrs, colors: [] }),
      status: params[2] as GarmentRow["status"],
      photo_ref: params[3],
      original_ref: params[4],
      embedding: params[5],
      added_at: params[6],
      last_worn_at: params[7],
      corrections: params[8],
    };
    const back = rowToGarment(row);
    expect(back.attrs.colors).toEqual(["black"]);
    // Valid palettes are untouched.
    const ok = rowToGarment({ ...row, attrs: JSON.stringify(garment.attrs) });
    expect(ok.attrs.colors).toEqual(garment.attrs.colors);
  });

  it("legacy rows without embedding map to undefined (silent contract preserved)", () => {
    const params = garmentRowParams({ ...garment, embedding: undefined });
    expect(params[5]).toBeNull();
    const row: GarmentRow = {
      id: params[0],
      attrs: params[1],
      status: params[2] as GarmentRow["status"],
      photo_ref: params[3],
      original_ref: params[4],
      embedding: params[5],
      added_at: params[6],
      last_worn_at: params[7],
      corrections: params[8],
    };
    const back = rowToGarment(row);
    expect(back.embedding).toBeUndefined();
  });
});
