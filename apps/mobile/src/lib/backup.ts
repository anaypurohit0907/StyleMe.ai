/**
 * Local-only closet backup.
 *
 * One ZIP (stored entries, no external zip dependency) containing a manifest,
 * wardrobe rows + corrections, wear log, safe settings, and referenced photos.
 * Destined for the user's chosen SAF folder; nothing is uploaded.
 */
import { File, Paths } from "expo-file-system";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { GarmentSchema, type Garment } from "@styleme/schema";
import { getDb, listGarments, metaGet } from "./db";
import { bytesToBase64, createStoredZip, readStoredZip, type ZipEntry } from "@styleme/engine";
import { GARMENT_UPSERT_SQL, garmentRowParams } from "./garment-row";

const SAFE_META_KEYS = [
  "name",
  "city",
  "vibes",
  "wardrobeSizeGuess",
  "onboarded",
  "laundry",
  "prefs",
  "explore",
  "pollsShown",
  "streakCelebration",
  "funnel",
  // T-208: safe string meta the app writes and a new-phone restore must keep
  // (all loaders parse defensively: tone safeParse, parseStoredCoords,
  // parseLastPick/parseStoredOccasion). deviceId + sync queue + capture ring
  // stay intentionally excluded.
  "toneProfile",
  "weatherLatLon",
  "lastOccasion",
  "occasionFreq",
  "occasionRecent",
  "lastPick",
] as const;

interface WearRow {
  id: number;
  garment_ids: string;
  worn_at: number;
  occasion: string | null;
  ts: number;
}

interface BackupPhoto {
  garmentId: string;
  kind: "cutout" | "original";
  file: string;
  bytes: number;
}

export interface BackupPayload {
  manifest: {
    schemaVersion: 1;
    app: "StyleMe";
    createdAt: string;
    counts: { garments: number; wearLog: number; photos: number };
    photos: BackupPhoto[];
    missingPhotos: number;
  };
  garments: Garment[];
  wearLog: WearRow[];
  meta: Record<string, string>;
}

export interface BackupResult {
  cancelled: boolean;
  fileName?: string;
  bytes?: number;
  garmentCount?: number;
  wearCount?: number;
  photoCount?: number;
  /** True when the ZIP was handed to the OS share sheet. */
  shared?: boolean;
}

function encodeUtf8(value: string): Uint8Array {
  const out: number[] = [];
  for (let i = 0; i < value.length; i++) {
    let code = value.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff && i + 1 < value.length) {
      const next = value.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        code = 0x10000 + ((code - 0xd800) << 10) + (next - 0xdc00);
        i++;
      }
    }
    if (code < 0x80) out.push(code);
    else if (code < 0x800) out.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    else if (code < 0x10000) {
      out.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    } else {
      out.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      );
    }
  }
  return Uint8Array.from(out);
}

function photoExt(uri: string, fallback: string): string {
  const match = uri.match(/\.(png|jpe?g|webp)$/i);
  return (match?.[0] ?? fallback).toLowerCase();
}

export async function collectBackup(): Promise<{ payload: BackupPayload; entries: ZipEntry[] }> {
  const garments = await listGarments();
  const db = await getDb();
  const wearLog = await db.getAllAsync<WearRow>(
    "SELECT id, garment_ids, worn_at, occasion, ts FROM wear_log ORDER BY worn_at ASC, id ASC",
  );
  const meta: Record<string, string> = {};
  for (const key of SAFE_META_KEYS) {
    const value = await metaGet(key);
    if (value != null) meta[key] = value;
  }

  const photos: BackupPhoto[] = [];
  const entries: ZipEntry[] = [];
  let missingPhotos = 0;

  for (const garment of garments) {
    const refs: Array<{ kind: "cutout" | "original"; uri: string }> = [];
    if (garment.photoRef) refs.push({ kind: "cutout", uri: garment.photoRef });
    if (garment.originalRef && garment.originalRef !== garment.photoRef) {
      refs.push({ kind: "original", uri: garment.originalRef });
    }
    for (const ref of refs) {
      try {
        const bytes = await new File(ref.uri).bytes();
        if (bytes.length === 0) throw new Error("empty photo");
        const ext = photoExt(ref.uri, ref.kind === "cutout" ? ".png" : ".jpg");
        const file = `photos/${garment.id}_${ref.kind}${ext}`;
        entries.push({ name: file, data: bytes });
        photos.push({ garmentId: garment.id, kind: ref.kind, file, bytes: bytes.length });
      } catch {
        missingPhotos++;
      }
    }
  }

  const payload: BackupPayload = {
    manifest: {
      schemaVersion: 1,
      app: "StyleMe",
      createdAt: new Date().toISOString(),
      counts: { garments: garments.length, wearLog: wearLog.length, photos: photos.length },
      photos,
      missingPhotos,
    },
    garments,
    wearLog,
    meta,
  };
  entries.unshift(
    { name: "manifest.json", data: encodeUtf8(JSON.stringify(payload.manifest, null, 2)) },
    { name: "wardrobe.json", data: encodeUtf8(JSON.stringify(payload, null, 2)) },
  );
  return { payload, entries };
}

export async function exportBackup(): Promise<BackupResult> {
  const { payload, entries } = await collectBackup();
  // T-282: include HHMM so two backups on the same day never collide (old
  // date-only files still match the styleme-backup-*.zip restore filter).
  const stamp = payload.manifest.createdAt.slice(0, 16).replace("T", "-").replace(":", "");
  const name = `styleme-backup-${stamp}.zip`;
  const bytes = createStoredZip(entries);
  const summary = {
    cancelled: false,
    fileName: name,
    bytes: bytes.length,
    garmentCount: payload.manifest.counts.garments,
    wearCount: payload.manifest.counts.wearLog,
    photoCount: payload.manifest.counts.photos,
  };

  if (await Sharing.isAvailableAsync()) {
    const cacheFile = new File(Paths.cache, name);
    await cacheFile.write(bytes);
    await Sharing.shareAsync(cacheFile.uri, {
      mimeType: "application/zip",
      dialogTitle: "Save your closet backup",
      UTI: "public.zip-archive",
    });
    return { ...summary, fileName: cacheFile.name, shared: true };
  }

  // iOS/Android fallback when the share sheet is unavailable: SAF folder.
  const permission = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
  if (!permission.granted) return { cancelled: true };
  const fileUri = await FileSystem.StorageAccessFramework.createFileAsync(
    permission.directoryUri,
    name,
    "application/zip",
  );
  await FileSystem.writeAsStringAsync(fileUri, bytesToBase64(bytes), {
    encoding: FileSystem.EncodingType.Base64,
  });
  // SAF providers may normalize the display name; report the file they made.
  const tail = (() => {
    try {
      return decodeURIComponent(fileUri.split("/").pop() ?? "");
    } catch {
      return fileUri.split("/").pop() ?? "";
    }
  })();
  const storedName = tail.split(":").pop()?.split("/").pop() || name;
  return { ...summary, fileName: storedName };
}

export function formatBackupSize(bytes: number): string {
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function decodeUtf8(bytes: Uint8Array): string {
  let out = "";
  let i = 0;
  while (i < bytes.length) {
    const a = bytes[i++] ?? 0;
    if (a < 0x80) {
      out += String.fromCharCode(a);
    } else if (a >= 0xc0 && a < 0xe0) {
      const b = bytes[i++] ?? 0;
      out += String.fromCharCode(((a & 0x1f) << 6) | (b & 0x3f));
    } else if (a >= 0xe0 && a < 0xf0) {
      const b = bytes[i++] ?? 0;
      const c = bytes[i++] ?? 0;
      out += String.fromCharCode(((a & 0x0f) << 12) | ((b & 0x3f) << 6) | (c & 0x3f));
    } else {
      const b = bytes[i++] ?? 0;
      const c = bytes[i++] ?? 0;
      const d = bytes[i++] ?? 0;
      const cp = ((a & 0x07) << 18) | ((b & 0x3f) << 12) | ((c & 0x3f) << 6) | (d & 0x3f);
      const s = cp - 0x10000;
      out += String.fromCharCode(0xd800 + (s >> 10), 0xdc00 + (s & 0x3ff));
    }
  }
  return out;
}

export interface RestoreResult {
  garmentCount: number;
  wearCount: number;
  photoCount: number;
  /** Manifest createdAt of the archive that was restored. */
  restoredFrom: string;
}

/**
 * T-123 — the way back. Parses a backup ZIP produced by `exportBackup`,
 * replaces garments + wear log + whitelisted safe meta, and writes the photo
 * entries into this install's document directory (photo refs are rewritten
 * to the current container path — iOS container UUIDs change on reinstall).
 */
export async function restoreBackup(zipBytes: Uint8Array): Promise<RestoreResult> {
  const entries = readStoredZip(zipBytes);
  const wardrobeBytes = entries.get("wardrobe.json");
  if (!wardrobeBytes) throw new Error("wardrobe.json missing from archive");
  let payload: BackupPayload;
  try {
    payload = JSON.parse(decodeUtf8(wardrobeBytes)) as BackupPayload;
  } catch {
    throw new Error("wardrobe.json is not valid JSON");
  }
  if (!payload || payload.manifest?.app !== "StyleMe" || payload.manifest.schemaVersion !== 1) {
    throw new Error("not a StyleMe backup (or a newer schema version)");
  }
  if (!Array.isArray(payload.garments) || !Array.isArray(payload.wearLog)) {
    throw new Error("backup is missing garments or wear log");
  }

  const docDir = FileSystem.documentDirectory;
  if (!docDir) throw new Error("no document directory");
  const photoDir = `${docDir}garments/`;
  await FileSystem.makeDirectoryAsync(photoDir, { intermediates: true }).catch(() => {});

  // T-124: validate the whole archive BEFORE the destructive replace — a
  // malformed garment/wear row rejects here with the wardrobe untouched.
  const validated: Garment[] = [];
  for (const raw of payload.garments) {
    const res = GarmentSchema.safeParse(raw);
    if (!res.success) throw new Error("backup contains an invalid garment");
    validated.push(res.data);
  }
  for (const row of payload.wearLog) {
    if (
      !row ||
      typeof row.garment_ids !== "string" ||
      typeof row.worn_at !== "number" ||
      typeof row.ts !== "number" ||
      (row.occasion !== null && row.occasion !== undefined && typeof row.occasion !== "string")
    ) {
      throw new Error("backup contains an invalid wear-log row");
    }
  }

  const baseName = (uri: string): string => uri.split("/").pop() ?? "";
  const garments: Garment[] = validated.map((g) => ({
    ...g,
    photoRef: g.photoRef ? `${photoDir}${baseName(g.photoRef)}` : g.photoRef,
    originalRef: g.originalRef ? `${photoDir}${baseName(g.originalRef)}` : g.originalRef,
  }));

  // T-272: stage archive photos as *.restore-tmp and only move them over the
  // live files AFTER the DB transaction commits — a DB failure/rollback must
  // not leave the previous wardrobe's photo files overwritten.
  const stagedPhotos: { tmp: string; ref: string }[] = [];
  let photoCount = 0;
  for (const photo of payload.manifest.photos ?? []) {
    const data = entries.get(photo.file);
    if (!data) continue;
    const g = garments.find((x) => x.id === photo.garmentId);
    const ref = g ? (photo.kind === "cutout" ? g.photoRef : g.originalRef) : null;
    if (!ref) continue;
    try {
      const tmp = `${ref}.restore-tmp`;
      await new File(tmp).write(data);
      stagedPhotos.push({ tmp, ref });
      photoCount++;
    } catch {
      // One photo write failure must not abort the restore.
    }
  }

  const db = await getDb();
  // T-124: one exclusive transaction — a mid-restore failure rolls back to
  // the prior wardrobe instead of leaving it wiped or half-restored.
  try {
    await db.withExclusiveTransactionAsync(async (txn) => {
      await txn.runAsync("DELETE FROM garments");
      await txn.runAsync("DELETE FROM wear_log");
      for (const g of garments) {
        await txn.runAsync(GARMENT_UPSERT_SQL, ...garmentRowParams(g));
      }
      for (const row of payload.wearLog) {
        await txn.runAsync(
          "INSERT INTO wear_log (garment_ids, worn_at, occasion, ts) VALUES (?, ?, ?, ?)",
          row.garment_ids,
          row.worn_at,
          row.occasion ?? null,
          row.ts,
        );
      }
      for (const key of SAFE_META_KEYS) {
        const value = payload.meta?.[key];
        if (typeof value === "string") {
          await txn.runAsync(
            "INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
            key,
            value,
          );
        }
      }
    });
  } catch (err) {
    // DB failed/rolled back: discard staged photos, leave live files untouched.
    for (const { tmp } of stagedPhotos) {
      try {
        new File(tmp).delete();
      } catch {
        // best-effort cleanup
      }
    }
    throw err;
  }
  // DB committed — swap staged photos into place.
  for (const { tmp, ref } of stagedPhotos) {
    try {
      const target = new File(ref);
      if (target.exists) target.delete();
      await new File(tmp).move(target);
    } catch {
      // One photo swap failure must not undo a committed restore.
    }
  }

  return {
    garmentCount: garments.length,
    wearCount: payload.wearLog.length,
    photoCount,
    restoredFrom: payload.manifest.createdAt,
  };
}
