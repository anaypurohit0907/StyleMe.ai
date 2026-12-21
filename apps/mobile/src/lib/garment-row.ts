/**
 * T-169: single source of truth for the local SQLite garment row ↔ Garment
 * mapping. The local schema previously omitted `embedding`, so capture's
 * 512-d MobileCLIP embedding was dropped on upsert (pair coherence + register
 * head silent on device). Keep the column list / SQL / params here so
 * upsert, read, and backup restore can never drift again.
 */
import type { Garment, GarmentAttrs, GarmentStatus } from "@styleme/schema";

export interface GarmentRow {
  id: string;
  attrs: string;
  status: GarmentStatus;
  photo_ref: string | null;
  original_ref: string | null;
  embedding: string | null;
  added_at: number;
  last_worn_at: number | null;
  corrections: string;
}

export const GARMENT_COLUMNS =
  "id, attrs, status, photo_ref, original_ref, embedding, added_at, last_worn_at, corrections" as const;

export const GARMENT_INSERT_SQL = `INSERT INTO garments (${GARMENT_COLUMNS})
 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;

export const GARMENT_UPSERT_SQL = `${GARMENT_INSERT_SQL}
 ON CONFLICT(id) DO UPDATE SET
   attrs = excluded.attrs,
   status = excluded.status,
   photo_ref = excluded.photo_ref,
   original_ref = excluded.original_ref,
   embedding = excluded.embedding,
   last_worn_at = excluded.last_worn_at,
   corrections = excluded.corrections`;

/**
 * T-179: defensive repair for legacy rows written before the TagEditors
 * deselect-last guard — `GarmentAttrsSchema` requires colors.min(1), and an
 * empty palette would make backup restore / worker sync validation reject
 * the row. Normalize on both write and read so existing bad rows heal.
 */
function normalizeAttrs(raw: unknown): GarmentAttrs {
  const attrs = raw as GarmentAttrs;
  if (!attrs || typeof attrs !== "object") return attrs;
  if (!Array.isArray(attrs.colors) || attrs.colors.length === 0) {
    return { ...attrs, colors: ["black"] };
  }
  return attrs;
}

export type GarmentRowParams = [
  string,
  string,
  string,
  string,
  string | null,
  string | null,
  number,
  number | null,
  string,
];

export function garmentRowParams(g: Garment): GarmentRowParams {
  return [
    g.id,
    JSON.stringify(normalizeAttrs(g.attrs)),
    g.status,
    g.photoRef,
    g.originalRef ?? null,
    g.embedding ?? null,
    g.addedAt,
    g.lastWornAt,
    JSON.stringify(g.corrections),
  ];
}

export function rowToGarment(r: GarmentRow): Garment {
  return {
    id: r.id,
    attrs: normalizeAttrs(JSON.parse(r.attrs)),
    status: r.status,
    photoRef: r.photo_ref ?? "",
    originalRef: r.original_ref ?? undefined,
    embedding: r.embedding ?? undefined,
    addedAt: r.added_at,
    lastWornAt: r.last_worn_at ?? null,
    corrections: JSON.parse(r.corrections || "[]"),
  };
}
