/**
 * T-204 — the only place in the app that deletes photo files.
 *
 * Media is id-keyed in two fixed directories:
 *   garments/<id>.jpg  — the original photo (persistPhoto, local.ts)
 *   cutouts/<id>.png   — the segmentation cutout (segment.ts; the mask
 *                        editor rewrites the same file in place)
 *
 * Before this module, nothing ever deleted a file (there was no
 * deleteAsync anywhere in the app source), so three sources of orphans
 * accumulated: item deletion (files outlived the row), capture
 * skip/retake/failed-shoot (the cutout is written at SHOOT time, before
 * any row exists), and backup restore-replace (T-124 leaves the previous
 * install's file set behind). Everything here is best-effort: a GC
 * failure must never surface as a user-visible error.
 */
import { Directory, File, Paths } from "expo-file-system";
import { errorText, log, logWarn } from "@/lib/pipeline-log";
import { listGarments } from "./db";

// Lazy (per-call) like segment.ts cutoutDir(): expo-file-system is not
// supported on web, and the router's static server-manifest bundle evaluates
// module top-levels — `Paths.document` at module scope crashed the release
// bundle (this.validatePath is not a function).
const garmentsDir = () => new Directory(Paths.document, "garments");
const cutoutsDir = () => new Directory(Paths.document, "cutouts");

/**
 * Delete one garment's media files. Best-effort: missing files are the
 * normal case (fallback captures never wrote a cutout), so a silent no-op
 * is success, not error.
 */
export function deleteGarmentMedia(id: string): void {
  const targets = [new File(garmentsDir(), `${id}.jpg`), new File(cutoutsDir(), `${id}.png`)];
  for (const target of targets) {
    try {
      if (target.exists) target.delete();
    } catch (err) {
      logWarn("media-gc", `delete ${target.name} failed: ${errorText(err)}`);
    }
  }
}

/**
 * Delete media files no garment row references — orphans from skipped /
 * retaken / failed captures, pre-T-204 deletions, and restore-replace
 * leftovers. Only safe at startup: a live capture draft is in-memory
 * component state, so nothing referenced-but-unsaved exists when this
 * runs. Best-effort per file; logs the removed count.
 */
export async function sweepOrphanedMedia(): Promise<void> {
  try {
    const keep = new Set((await listGarments()).map((g) => g.id));
    let removed = 0;
    for (const dir of [garmentsDir(), cutoutsDir()]) {
      if (!dir.exists) continue;
      for (const entry of dir.list()) {
        if (!(entry instanceof File)) continue;
        // Every file these directories hold is <id>.<ext>; a stem that is
        // not a live garment id is an orphan by construction.
        const id = entry.name.replace(/\.[a-z0-9]+$/i, "");
        if (keep.has(id)) continue;
        try {
          entry.delete();
          removed++;
        } catch (err) {
          logWarn("media-gc", `sweep: delete ${dir.name}/${entry.name} failed: ${errorText(err)}`);
        }
      }
    }
    if (removed > 0) log("media-gc", `sweep: removed ${removed} orphan file(s)`);
  } catch (err) {
    logWarn("media-gc", `sweep failed: ${errorText(err)}`);
  }
}
