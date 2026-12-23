/**
 * Local wardrobe database (expo-sqlite).
 *
 * The phone is the source of truth; the worker is a sync + decision target.
 * Schema mirrors apps/worker/migrations/0001_init.sql (subset: no users
 * table on-device — device id lives in meta).
 */
import * as SQLite from "expo-sqlite";
import type { Garment, GarmentStatus, LearnEvent, LaundryEvent, RecommendContext, ScoredOutfit } from "@styleme/schema";
import {
  GARMENT_UPSERT_SQL,
  garmentRowParams,
  rowToGarment,
  type GarmentRow,
} from "./garment-row";

let db: SQLite.SQLiteDatabase | null = null;

export async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (db) return db;
  db = await SQLite.openDatabaseAsync("styleme.db");
  await db.execAsync("PRAGMA journal_mode = WAL;");
  await db.execAsync("ALTER TABLE garments ADD COLUMN original_ref TEXT;").catch(() => {});
  // T-169: existing installs created before embedding persistence.
  await db.execAsync("ALTER TABLE garments ADD COLUMN embedding TEXT;").catch(() => {});
  await db.execAsync(`
CREATE TABLE IF NOT EXISTS garments (
  id TEXT PRIMARY KEY,
  attrs TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'available',
  photo_ref TEXT,
  original_ref TEXT,
  embedding TEXT,
  added_at INTEGER NOT NULL,
  last_worn_at INTEGER,
  corrections TEXT NOT NULL DEFAULT '[]'
);
CREATE TABLE IF NOT EXISTS wear_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  garment_ids TEXT NOT NULL,
  worn_at INTEGER NOT NULL,
  occasion TEXT,
  ts INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS suggestions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  offered TEXT NOT NULL,
  picked TEXT,
  context TEXT,
  ts INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS meta (
  key TEXT PRIMARY KEY,
  value TEXT
);
`);
  return db;
}

// --- meta (device id, token, onboarding, tone) ------------------------------

export async function metaGet(key: string): Promise<string | null> {
  const d = await getDb();
  const row = await d.getFirstAsync<{ value: string | null }>("SELECT value FROM meta WHERE key = ?", key);
  return row?.value ?? null;
}

export async function metaSet(key: string, value: string): Promise<void> {
  const d = await getDb();
  await d.runAsync(
    "INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    key,
    value,
  );
}

// --- privacy-safe funnel counters (T-058) -----------------------------------
// Counts only. No device id, content, photo, or per-event timestamp leaves
// this table; the summary is shown in Settings → Diagnostics.

export type FunnelEvent =
  | "onboarding_start"
  | "onboarding_step_1"
  | "onboarding_step_2"
  | "onboarding_complete"
  | "first_capture"
  | "capture_shot"
  | "capture_retake"
  | "capture_skip"
  | "capture_saved"
  // T-168c: freehand cutout adjustment (open/done pair; the duration + stroke
  // telemetry rides the pipeline log — funnel rows are counters only).
  | "capture_adjustcutout_open"
  | "capture_adjustcutout_done"
  | "fabric_probe_pass"
  | "fabric_probe_floor"
  | "first_wear"
  | "wear_logged"
  | "streak_milestone"
  | "poll_answered";

const FUNNEL_KEY = "funnel";

export async function getFunnel(): Promise<Partial<Record<FunnelEvent, number>>> {
  const raw = await metaGet(FUNNEL_KEY);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    const out: Partial<Record<FunnelEvent, number>> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof v === "number" && Number.isFinite(v) && v >= 0) {
        out[k as FunnelEvent] = Math.floor(v);
      }
    }
    return out;
  } catch {
    return {};
  }
}

/** Increment one counter; returns the new count. Storage failure is silent. */
export async function bumpFunnel(event: FunnelEvent): Promise<number> {
  try {
    const counts = await getFunnel();
    const next = (counts[event] ?? 0) + 1;
    counts[event] = next;
    await metaSet(FUNNEL_KEY, JSON.stringify(counts));
    return next;
  } catch {
    return 0;
  }
}

// --- garments ----------------------------------------------------------------

export async function upsertGarment(g: Garment): Promise<void> {
  const d = await getDb();
  await d.runAsync(GARMENT_UPSERT_SQL, ...garmentRowParams(g));
}

export async function listGarments(): Promise<Garment[]> {
  const d = await getDb();
  const rows = await d.getAllAsync<GarmentRow>("SELECT * FROM garments ORDER BY added_at DESC");
  return rows.map(rowToGarment);
}

export async function setGarmentStatus(ids: string[], status: GarmentStatus): Promise<void> {
  const d = await getDb();
  for (const id of ids) {
    await d.runAsync("UPDATE garments SET status = ? WHERE id = ?", status, id);
  }
}

export async function countGarments(): Promise<number> {
  const d = await getDb();
  const row = await d.getFirstAsync<{ n: number }>("SELECT COUNT(*) AS n FROM garments");
  return row?.n ?? 0;
}

export async function getGarment(id: string): Promise<Garment | null> {
  const d = await getDb();
  const r = await d.getFirstAsync<GarmentRow>("SELECT * FROM garments WHERE id = ?", id);
  if (!r) return null;
  return rowToGarment(r);
}

export async function deleteGarment(id: string): Promise<void> {
  const d = await getDb();
  await d.runAsync("DELETE FROM garments WHERE id = ?", id);
  // T-204: the piece's files die with its row. Best-effort — a GC failure
  // must never surface as a delete failure (the row is gone either way).
  // require() — media-gc pulls expo-file-system, which must stay out of the
  // router-server web manifest graph (see the retag backfill in _layout.tsx).
  const { deleteGarmentMedia } = require("./media-gc") as typeof import("./media-gc");
  deleteGarmentMedia(id);
}

// --- learning log (local mirror of what we push to the worker) ---------------

export interface WearEntry {
  wornAt: number;
  occasion: string | null;
}

/** Recent wears that included this garment, newest first. */
export async function listWearHistory(garmentId: string, limit = 10): Promise<WearEntry[]> {
  const d = await getDb();
  // Filter in SQL so the limit applies to this garment's wears, not a global
  // newest-N window. The JSON array stores ids as quoted strings; escape LIKE
  // wildcards in the id so "demo_0" cannot match "demoX0".
  const escaped = garmentId.replace(/[\\%_]/g, (m) => `\\${m}`);
  const rows = await d.getAllAsync<{ worn_at: number; occasion: string | null }>(
    "SELECT worn_at, occasion FROM wear_log WHERE garment_ids LIKE ? ESCAPE '\\' ORDER BY worn_at DESC LIMIT ?",
    `%"${escaped}"%`,
    limit,
  );
  return rows.map((row) => ({ wornAt: row.worn_at, occasion: row.occasion }));
}

export async function logWear(garmentIds: string[], occasion: string, ts: number): Promise<void> {
  const d = await getDb();
  await d.runAsync(
    "INSERT INTO wear_log (garment_ids, worn_at, occasion, ts) VALUES (?, ?, ?, ?)",
    JSON.stringify(garmentIds),
    ts,
    occasion,
    ts,
  );
  for (const id of garmentIds) {
    await d.runAsync("UPDATE garments SET last_worn_at = ? WHERE id = ?", ts, id);
  }
}

/**
 * T-278: reverse the wear row that `logWear(garmentIds, ts)` just wrote.
 * Deletes only the row with the same (garment_ids, ts) pair, and restores
 * each garment's `last_worn_at` to its exact pre-pick value (`lastWornBefore`,
 * NULL = never worn) — including T-138 manual "wearing today" stamps, which
 * have no wear_log row and a recomputation from remaining rows would erase.
 * The `last_worn_at = ts` guard restores only when THIS pick's stamp is still
 * current: a newer wear of the same garment inside the undo window wins.
 */
export async function undoWear(
  garmentIds: string[],
  ts: number,
  lastWornBefore: Record<string, number | null>,
): Promise<void> {
  const d = await getDb();
  await d.runAsync(
    "DELETE FROM wear_log WHERE garment_ids = ? AND ts = ?",
    JSON.stringify(garmentIds),
    ts,
  );
  for (const id of garmentIds) {
    await d.runAsync(
      "UPDATE garments SET last_worn_at = ? WHERE id = ? AND last_worn_at = ?",
      lastWornBefore[id] ?? null,
      id,
      ts,
    );
  }
}

/**
 * T-138: stamp a manual "wearing today" wear. Only `last_worn_at` — no
 * wear_log row: streak/first-outfit and the learn loop are outfit-pick
 * concepts from Today's "Wear this"; a status flip must not consume them.
 */
export async function markGarmentWorn(id: string, ts: number): Promise<void> {
  const d = await getDb();
  await d.runAsync("UPDATE garments SET last_worn_at = ? WHERE id = ?", ts, id);
}

export async function logSuggestion(
  offered: ScoredOutfit[],
  picked: string | null,
  context: RecommendContext,
): Promise<void> {
  const d = await getDb();
  await d.runAsync(
    "INSERT INTO suggestions (offered, picked, context, ts) VALUES (?, ?, ?, ?)",
    JSON.stringify(offered.map((o) => o.garmentIds)),
    picked,
    JSON.stringify(context),
    context.now,
  );
}

export async function lastSuggestion(): Promise<{
  offered: string[][];
  picked: string | null;
  context: RecommendContext;
} | null> {
  const d = await getDb();
  const row = await d.getFirstAsync<{ offered: string; picked: string | null; context: string }>(
    "SELECT offered, picked, context FROM suggestions ORDER BY ts DESC LIMIT 1",
  );
  if (!row) return null;
  return {
    offered: JSON.parse(row.offered),
    picked: row.picked,
    context: JSON.parse(row.context),
  };
}

export type { LearnEvent, LaundryEvent };
