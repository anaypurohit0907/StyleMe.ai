import type { Garment, GarmentAttrs, FabricClass } from "./index";
import {
  ColorNameSchema,
  FabricClassSchema,
  FitSchema,
  MaterialSchema,
  PatternSchema,
  SeasonSchema,
  SlotSchema,
} from "./index";

type Correction = Garment["corrections"][number];

const CORRECTABLE_FIELDS = [
  "slot",
  "colors",
  "colorHsv",
  "pattern",
  "fit",
  "formality",
  "season",
  "material",
  "subtype",
  "nickname",
  "fabric",
] as const;

type CorrectableField = (typeof CORRECTABLE_FIELDS)[number];

const SLOTS = new Set<string>(SlotSchema.options);
const COLORS = new Set<string>(ColorNameSchema.options);
const PATTERNS = new Set<string>(PatternSchema.options);
const FITS = new Set<string>(FitSchema.options);
const SEASONS = new Set<string>(SeasonSchema.options);
const MATERIALS = new Set<string>(MaterialSchema.options);
const FABRIC_CLASS_SET = new Set<string>(FabricClassSchema.options);

/** T-173: compact HSV serialization (`h,s,v|h,s,v`) — fits CorrectionSchema max 64. */
function serializeColorHsv(attrs: GarmentAttrs): string {
  const list = attrs.colorHsv ?? [];
  if (list.length === 0) return "";
  return list
    .map((p) => `${Math.round(p.h * 10) / 10},${Math.round(p.s * 1000) / 1000},${Math.round(p.v * 1000) / 1000}`)
    .join("|");
}

function parseColorHsv(raw: string): GarmentAttrs["colorHsv"] | null {
  if (!raw) return undefined;
  const out: NonNullable<GarmentAttrs["colorHsv"]> = [];
  for (const part of raw.split("|").slice(0, 3)) {
    const bits = part.split(",");
    if (bits.length !== 3) return null;
    const h = Number(bits[0]);
    const s = Number(bits[1]);
    const v = Number(bits[2]);
    if (
      !Number.isFinite(h) ||
      !Number.isFinite(s) ||
      !Number.isFinite(v) ||
      h < 0 ||
      h > 360 ||
      s < 0 ||
      s > 1 ||
      v < 0 ||
      v > 1
    ) {
      return null;
    }
    out.push({ h, s, v });
  }
  return out;
}

function fieldValue(attrs: GarmentAttrs, field: CorrectableField): string {
  if (field === "colors") return attrs.colors.join(",");
  if (field === "colorHsv") return serializeColorHsv(attrs);
  if (field === "formality") return String(attrs.formality);
  if (field === "subtype") return attrs.subtype ?? "";
  if (field === "nickname") return attrs.nickname ?? "";
  // T-107: fabric is an object; diff on its class so corrections record reads.
  if (field === "fabric") return attrs.fabric?.class ?? "";
  return String(attrs[field]);
}

/** Diff two tag drafts into append-only correction records. */
export function diffCorrections(
  before: GarmentAttrs,
  after: GarmentAttrs,
  at = Date.now(),
): Correction[] {
  const out: Correction[] = [];
  for (const field of CORRECTABLE_FIELDS) {
    const from = fieldValue(before, field);
    const to = fieldValue(after, field);
    if (from !== to) out.push({ field, from, to, at });
  }
  return out;
}

/** Apply user corrections after model inference. Latest correction per field wins. */
export function applyCorrections(attrs: GarmentAttrs, corrections: Correction[]): GarmentAttrs {
  if (corrections.length === 0) return attrs;
  const next: GarmentAttrs = { ...attrs, colors: [...attrs.colors] };
  const ordered = [...corrections].sort((a, b) => a.at - b.at);
  for (const c of ordered) {
    switch (c.field) {
      case "slot":
        if (SLOTS.has(c.to)) next.slot = c.to as GarmentAttrs["slot"];
        break;
      case "colors": {
        const colors = c.to
          .split(",")
          .filter((color) => COLORS.has(color)) as GarmentAttrs["colors"];
        if (colors.length > 0) {
          next.colors = colors;
          // T-173: a palette-only colors correction invalidates any stale
          // parallel HSV list; a same-timestamp colorHsv correction re-applies.
          delete next.colorHsv;
        }
        break;
      }
      case "colorHsv": {
        const parsed = parseColorHsv(c.to);
        if (parsed === null) break;
        if (parsed === undefined) {
          delete next.colorHsv;
        } else if (parsed.length === next.colors.length) {
          next.colorHsv = parsed;
        }
        break;
      }
      case "pattern":
        if (PATTERNS.has(c.to)) next.pattern = c.to as GarmentAttrs["pattern"];
        break;
      case "fit":
        if (FITS.has(c.to)) next.fit = c.to as GarmentAttrs["fit"];
        break;
      case "formality": {
        const n = Number(c.to);
        if (Number.isInteger(n)) {
          next.formality = Math.max(1, Math.min(5, n)) as GarmentAttrs["formality"];
        }
        break;
      }
      case "season":
        if (SEASONS.has(c.to)) next.season = c.to as GarmentAttrs["season"];
        break;
      case "material":
        if (MATERIALS.has(c.to)) next.material = c.to as GarmentAttrs["material"];
        break;
      case "subtype":
        next.subtype = c.to || undefined;
        break;
      case "nickname":
        next.nickname = c.to || undefined;
        break;
      case "fabric": {
        // T-107: user corrections carry class only; confidence 1 = human
        // override outranks the classifier. T-135: empty `to` = the user
        // cleared fabric ("none") — honor it on re-scan instead of letting
        // the model read resurrect.
        if (FABRIC_CLASS_SET.has(c.to)) {
          next.fabric = {
            class: c.to as FabricClass,
            confidence: 1,
          };
          // T-159: the wash band was measured under class denim — a
          // correction moving the class off denim voids the stale read.
          if (c.to !== "denim") delete next.denim;
        } else if (c.to === "") {
          delete next.fabric;
          // T-159: clearing fabric also voids the wash band measured under denim.
          delete next.denim;
        }
        break;
      }
    }
  }
  return next;
}
