/**
 * Wardrobe-depth arithmetic — the honest version of "what more pieces buy".
 *
 * Pure, local math on the garment list; no engine behavior, no network.
 * Every number surfaced to the user is a COMBINATION count, never a
 * "look" promise (rotation cooldowns make new ≠ immediate).
 */
import type { Garment } from "@styleme/schema";
import { isNeutral, PALETTE } from "@styleme/engine";

/** Complete pair-shape combinations: tops×bottoms×shoes + dresses×shoes. */
export function outfitCombinations(
  tops: number,
  bottoms: number,
  dresses: number,
  shoes: number,
): number {
  return tops * bottoms * shoes + dresses * shoes;
}

export interface DepthRead {
  /** Non-retired pieces captured toward the target. */
  pieces: number;
  /**
   * The user's onboarding size guess (T-030), clamped 10–60 — or null when
   * they never gave one: no fixed targets are ever invented (Anay Q-006 #2);
   * the meter and depth card hide instead.
   */
  target: number | null;
  /** Photo'd, non-retired, available pieces — the register-shift gate. */
  photoPieces: number;
  /**
   * The core slot whose next addition unlocks the most combinations.
   * Only core slots (top/bottom/dress/shoes) claim unlocks — outerwear
   * and accessories ride contextual attach, so no honest count exists.
   * `colorNote`/`formalityNote` name WHAT to add (Anay's Q-006 #2):
   * the wardrobe's missing tone or formality range, not just the slot.
   */
  unlock?: {
    slot: string;
    label: string;
    unlocks: number;
    colorNote?: string;
    formalityNote?: string;
  };
}

const SLOT_LABEL: Record<string, string> = {
  top: "top",
  bottom: "bottom",
  dress: "dress",
  shoes: "pair of shoes",
};

/**
 * Depth read for Today + Wardrobe. `target` is the T-030 size guess.
 * The unlock line is only produced when a core slot is thin (≤2) — a deep
 * wardrobe gets no nudge, by design (quiet tone, never homework).
 */
export function depthRead(wardrobe: Garment[], target: number | null): DepthRead {
  const active = wardrobe.filter((g) => g.status !== "retired");
  const counts = { top: 0, bottom: 0, dress: 0, shoes: 0 } as Record<string, number>;
  let photoPieces = 0;
  for (const g of active) {
    if (g.attrs.slot in counts) counts[g.attrs.slot]!++;
    if (g.photoRef && g.status === "available") photoPieces++;
  }
  const now = outfitCombinations(counts.top!, counts.bottom!, counts.dress!, counts.shoes!);

  let best: DepthRead["unlock"];
  for (const slot of ["top", "bottom", "dress", "shoes"] as const) {
    // Shoes gate every outfit; a missing shoe slot means zero combos —
    // adding shoes is the unlock only when combos exist to multiply.
    if (slot !== "shoes" && counts.shoes === 0) continue;
    if (counts[slot]! > 2) continue; // deep slot — no nudge
    const next = { ...counts, [slot]: counts[slot]! + 1 };
    const unlocks =
      outfitCombinations(next.top!, next.bottom!, next.dress!, next.shoes!) - now;
    if (unlocks > 0 && (!best || unlocks > best.unlocks)) {
      best = { slot, label: SLOT_LABEL[slot]!, unlocks };
    }
  }

  if (best) {
    const notes = gapNotes(active);
    best.colorNote = notes.colorNote;
    best.formalityNote = notes.formalityNote;
  }

  return {
    pieces: active.length,
    target,
    photoPieces,
    unlock: best,
  };
}

/**
 * The "tell them WHAT to add" half (Anay's Q-006 #2): the wardrobe's
 * missing tone and formality range, read from what's actually owned.
 * Conservative — a wardrobe that already has range gets no note.
 */
function gapNotes(active: Garment[]): { colorNote?: string; formalityNote?: string } {
  let chromatic = 0;
  let warm = 0;
  let cool = 0;
  let smart = 0; // formality >= 4
  let casual = 0; // formality <= 2
  for (const g of active) {
    for (const c of g.attrs.colors) {
      const def = PALETTE[c];
      if (!def || def.neutral) continue;
      chromatic++;
      if (def.temp === "warm") warm++;
      else cool++;
    }
    if (g.attrs.formality >= 4) smart++;
    else if (g.attrs.formality <= 2) casual++;
  }

  const notes: { colorNote?: string; formalityNote?: string } = {};
  if (chromatic === 0) {
    notes.colorNote = "with some color";
  } else if (chromatic >= 2 && (warm === 0 || cool === 0)) {
    // All the color leans one temperature — name the balancing tone.
    notes.colorNote = warm === 0 ? "in a warmer tone" : "in a cooler tone";
  }
  if (smart === 0) {
    notes.formalityNote = "that can dress up";
  } else if (casual === 0) {
    notes.formalityNote = "for dressed-down days";
  }
  return notes;
}

/**
 * Assemble the full named gap line, both surfaces' single source:
 * "A bottom with some color that can dress up adds 6 fresh combinations."
 * Notes concatenate without comma chains (Rei's review note); `null` when
 * there is no honest unlock to name.
 */
export function unlockPhrase(read: DepthRead): string | null {
  const u = read.unlock;
  if (!u) return null;
  let head = `A ${u.label}`;
  if (u.colorNote) head += ` ${u.colorNote}`;
  if (u.formalityNote) head += ` ${u.formalityNote}`;
  return `${head} adds ${u.unlocks} fresh combination${u.unlocks === 1 ? "" : "s"}.`;
}
