/**
 * T-092 — compatibility priors from public co-occurrence.
 *
 * Two human-labelled sources that exist locally (or are small enough to pull
 * without a phone/Colab):
 *
 *   1. Fashionpedia street photos (test split): co-worn garment annotations
 *      with category + pattern/silhouette attributes; colours are derived
 *      from the HF val image masks by ml/scripts/extract_street_colors.py.
 *      Positives = garment pairs in the same photo. Lift = observed/expected
 *      under the independent garment marginals.
 *   2. Fashion Product Images catalogue (styles.csv, 44k products):
 *      human-labelled usage / articleType / baseColour — attribute priors for
 *      formality-occasion and colour-formality, not outfit co-occurrence.
 *
 * Polyvore annotations in ml/raw/polyvore have IDs + categories only (no item
 * attributes), and item-ID co-occurrence is already a negative result
 * (compat_baseline.json: FITB top-1 0.2423 vs 0.25 random). Attribute-level
 * Polyvore priors stay blocked until items are tagged; noted in the report.
 *
 * Output (deterministic):
 *   docs/ORACLE_PACKS/compat-priors.md
 *   docs/ORACLE_PACKS/compat-priors.json
 *
 * Run:
 *   python3 ml/scripts/extract_street_colors.py   # needs raw Fashionpedia files
 *   npx vite-node ml/scripts/oracle_priors.ts
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

type Slot = "top" | "bottom" | "dress" | "outerwear" | "shoes" | "accessory";
const SLOTS: Slot[] = ["top", "bottom", "dress", "outerwear", "shoes", "accessory"];
const ALL_COLORS = [
  "black", "white", "cream", "grey", "navy", "tan", "brown",
  "red", "orange", "yellow", "green", "teal", "blue", "purple", "pink", "rust",
] as const;
type ColorName = (typeof ALL_COLORS)[number];
const NEUTRALS = new Set<string>(["black", "white", "cream", "grey", "navy", "tan", "brown"]);
const WARMS = new Set<string>(["red", "orange", "yellow", "pink", "rust"]);
const COOLS = new Set<string>(["green", "teal", "blue", "purple"]);

const FP_ANN = "ml/raw/fashionpedia/test.json";
const FP_COLORS = "ml/raw/fashionpedia/ann_colors.json";
const FPI_CSV = "ml/data/fashion-product/styles.csv";
const RATED = "docs/ORACLE_PACKS/batch-01-rated.md";
const VERDICTS = "docs/ORACLE_PACKS/verdicts.json";
const OUT_MD = "docs/ORACLE_PACKS/compat-priors.md";
const OUT_JSON = "docs/ORACLE_PACKS/compat-priors.json";

// Fashionpedia garment categories -> engine slot + heuristic formality.
// Formality is a derived vocabulary bridge (the dataset has no formality
// labels), aligned with oracle_packs.ts archetype defaults. Parts/closures/
// decorations are excluded via supercategory.
const FP_PARTS = new Set(["garment parts", "closures", "decorations"]);
const CAT_SLOT: Record<string, Slot> = {
  "shirt, blouse": "top",
  "top, t-shirt, sweatshirt": "top",
  sweater: "top",
  cardigan: "outerwear",
  jacket: "outerwear",
  vest: "outerwear",
  pants: "bottom",
  shorts: "bottom",
  skirt: "bottom",
  coat: "outerwear",
  dress: "dress",
  jumpsuit: "dress",
  cape: "outerwear",
  glasses: "accessory",
  hat: "accessory",
  "headband, head covering, hair accessory": "accessory",
  tie: "accessory",
  glove: "accessory",
  watch: "accessory",
  belt: "accessory",
  "leg warmer": "accessory",
  "tights, stockings": "accessory",
  sock: "accessory",
  shoe: "shoes",
  "bag, wallet": "accessory",
  scarf: "accessory",
  umbrella: "accessory",
};
const CAT_FORM: Record<string, number> = {
  "shirt, blouse": 4,
  "top, t-shirt, sweatshirt": 2,
  sweater: 3,
  cardigan: 3,
  jacket: 3,
  vest: 3,
  pants: 3,
  shorts: 2,
  skirt: 3,
  coat: 4,
  dress: 3,
  jumpsuit: 3,
  cape: 4,
  glasses: 2,
  hat: 2,
  "headband, head covering, hair accessory": 2,
  tie: 4,
  glove: 2,
  watch: 3,
  belt: 3,
  "leg warmer": 1,
  "tights, stockings": 2,
  sock: 1,
  shoe: 2,
  "bag, wallet": 3,
  scarf: 3,
  umbrella: 2,
};
const PATTERN_ATTR: Record<string, "plain" | "pattern"> = {
  "plain (pattern)": "plain",
  abstract: "pattern",
  cartoon: "pattern",
  "letters, numbers": "pattern",
  check: "pattern",
  dot: "pattern",
  floral: "pattern",
  geometric: "pattern",
  stripe: "pattern",
};

// Fashion Product Images articleType -> slot / formality. Same vocabulary
// bridge as above; used only to estimate P(usage | slot, formality) priors.
const FPI_AMAP: Record<string, [Slot, number]> = {};
const amap = (names: string[], slot: Slot, f: number) => {
  for (const n of names) FPI_AMAP[n] = [slot, f];
};
amap(["Tshirts", "Tops", "Camisoles", "Sweatshirts"], "top", 2);
amap(["Shirts"], "top", 4);
amap(["Kurtas", "Kurtis", "Tunics", "Sweaters"], "top", 3);
amap(["Jackets"], "outerwear", 3);
amap(["Trousers"], "bottom", 4);
amap(["Jeans", "Jeggings", "Leggings", "Capris", "Shorts"], "bottom", 2);
amap(["Track Pants", "Lounge Pants", "Lounge Shorts"], "bottom", 1);
amap(["Skirts"], "bottom", 3);
amap(["Dresses"], "dress", 3);
amap(["Sarees", "Kurta Sets"], "dress", 4);
amap(["Formal Shoes"], "shoes", 5);
amap(["Heels"], "shoes", 4);
amap(["Casual Shoes", "Flats", "Sandals"], "shoes", 2);
amap(["Sports Shoes", "Flip Flops", "Sports Sandals"], "shoes", 1);
amap(["Watches", "Handbags", "Wallets", "Belts", "Clutches", "Scarves"], "accessory", 3);
amap(["Sunglasses", "Backpacks", "Caps", "Gloves", "Stockings", "Socks"], "accessory", 2);
amap(["Ties", "Cufflinks", "Accessory Gift Set", "Suspenders"], "accessory", 4);

const FPI_CMAP: Record<string, ColorName> = {
  Black: "black", White: "white", Cream: "cream", "Off White": "white",
  Beige: "cream", Khaki: "tan", Grey: "grey", "Grey Melange": "grey",
  Charcoal: "black", Steel: "grey", "Navy Blue": "navy", Blue: "blue",
  "Turquoise Blue": "blue", Teal: "teal", "Sea Green": "teal",
  Brown: "brown", "Coffee Brown": "brown", "Mushroom Brown": "brown",
  Taupe: "tan", Tan: "tan", Red: "red", Maroon: "red", Burgundy: "red",
  Orange: "orange", Peach: "orange", Coral: "orange", Yellow: "yellow",
  Mustard: "yellow", Gold: "yellow", Metallic: "yellow", Bronze: "brown",
  Copper: "brown", Green: "green", Olive: "green", "Lime Green": "green",
  "Fluorescent Green": "green", Purple: "purple", Lavender: "purple",
  Mauve: "pink", Magenta: "pink", Pink: "pink", Rose: "pink", Rust: "rust",
  Silver: "grey", Skin: "cream", Nude: "cream",
};

const USAGES = ["Casual", "Sports", "Ethnic", "Formal", "Smart Casual", "Party", "Travel"] as const;
type Usage = (typeof USAGES)[number];

const CONTEXT_Q: Record<string, Partial<Record<Usage, number>>> = {
  office: { Formal: 0.55, "Smart Casual": 0.1, Casual: 0.35 },
  party: { Formal: 0.5, Party: 0.15, "Smart Casual": 0.15, Casual: 0.2 },
  date: { "Smart Casual": 0.25, Formal: 0.25, Casual: 0.45, Party: 0.05 },
  gym: { Sports: 0.65, Casual: 0.35 },
  beach: { Sports: 0.5, Casual: 0.45, Travel: 0.05 },
  errands: { Casual: 0.8, Sports: 0.15, Travel: 0.05 },
  casual: { Casual: 0.8, Sports: 0.15, "Smart Casual": 0.05 },
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function pct(n: number, digits = 1): string {
  return `${(n * 100).toFixed(digits)}%`;
}
function nf(n: number, digits = 2): string {
  return n.toFixed(digits);
}
function mdTable(headers: string[], rows: string[][]): string[] {
  return [
    `| ${headers.join(" | ")} |`,
    `| ${headers.map(() => "---").join(" | ")} |`,
    ...rows.map((r) => `| ${r.join(" | ")} |`),
  ];
}
function pairKey(a: string, b: string): string {
  return a < b ? `${a}+${b}` : `${b}+${a}`;
}
function slotPairKey(a: Slot, b: Slot): string {
  return SLOTS.indexOf(a) <= SLOTS.indexOf(b) ? `${a}+${b}` : `${b}+${a}`;
}
function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (quoted) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i++;
        } else quoted = false;
      } else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out;
}
function smoothed(counts: number[]): number[] {
  const total = counts.reduce((a, b) => a + b, 0);
  const denom = total + 0.5 * counts.length;
  return counts.map((c) => (c + 0.5) / denom);
}
function sum(arr: number[]): number {
  return arr.reduce((a, b) => a + b, 0);
}

// ---------------------------------------------------------------------------
// Fashionpedia
// ---------------------------------------------------------------------------

interface FpCat { id: number; name: string; supercategory: string }
interface FpAttr { id: number; name: string; supercategory: string }
interface FpAnn { id: number; image_id: number; category_id: number; attribute_ids: number[] }
interface FpData { categories: FpCat[]; attributes: FpAttr[]; images: { id: number }[]; annotations: FpAnn[] }
interface StreetGarment {
  annId: number;
  slot: Slot;
  cat: string;
  formality: number;
  pattern: "plain" | "pattern" | null;
  color: ColorName | null;
  labDist: number | null;
}
interface ColorCache {
  meta: Record<string, unknown>;
  colors: Record<string, Record<string, { color: string; rgb: number[]; labDist: number; px: number }>>;
}

function loadStreet(data: FpData, cache: ColorCache | null): Map<number, StreetGarment[]> {
  const catById = new Map(data.categories.map((c) => [c.id, c]));
  const attrById = new Map(data.attributes.map((a) => [a.id, a]));
  const byImage = new Map<number, StreetGarment[]>();
  for (const ann of data.annotations) {
    const cat = catById.get(ann.category_id);
    if (!cat || FP_PARTS.has(cat.supercategory)) continue;
    const slot = CAT_SLOT[cat.name];
    const baseForm = CAT_FORM[cat.name];
    if (!slot || baseForm === undefined) throw new Error(`unmapped Fashionpedia category: ${cat.name}`);
    const attrNames = ann.attribute_ids.map((id) => attrById.get(id)?.name ?? "");
    let formality = baseForm;
    if (cat.name === "pants" && (attrNames.includes("jeans") || attrNames.includes("leggings"))) formality = 2;
    if (cat.name === "dress" && attrNames.includes("gown")) formality = 5;
    let hasPlain = false;
    let hasPattern = false;
    for (const name of attrNames) {
      const p = PATTERN_ATTR[name];
      if (p === "plain") hasPlain = true;
      else if (p === "pattern") hasPattern = true;
    }
    const pattern = hasPattern ? "pattern" : hasPlain ? "plain" : null;
    const c = cache?.colors[String(ann.image_id)]?.[String(ann.id)];
    const color = c && (ALL_COLORS as readonly string[]).includes(c.color) ? (c.color as ColorName) : null;
    const labDist = c?.labDist ?? null;
    const g: StreetGarment = { annId: ann.id, slot, cat: cat.name, formality, pattern, color, labDist };
    const list = byImage.get(ann.image_id);
    if (list) list.push(g);
    else byImage.set(ann.image_id, [g]);
  }
  return byImage;
}

// ---------------------------------------------------------------------------
// Fashion Product Images catalogue
// ---------------------------------------------------------------------------

interface FpiRow { usage: Usage; articleType: string; color: ColorName; slot: Slot; formality: number }

function loadFpi(): { rawRows: number; rows: FpiRow[]; unmappedColors: number } {
  const text = readFileSync(FPI_CSV, "utf8");
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const header = parseCsvLine(lines[0]!);
  const iType = header.indexOf("articleType");
  const iUsage = header.indexOf("usage");
  const iColour = header.indexOf("baseColour");
  if (iType < 0 || iUsage < 0 || iColour < 0) throw new Error("styles.csv missing expected columns");
  let unmappedColors = 0;
  const rows: FpiRow[] = [];
  for (const line of lines.slice(1)) {
    const cells = parseCsvLine(line);
    const articleType = cells[iType] ?? "";
    const usage = cells[iUsage] ?? "";
    const baseColour = cells[iColour] ?? "";
    const mapped = FPI_AMAP[articleType];
    if (!mapped) continue;
    if (!(USAGES as readonly string[]).includes(usage)) continue;
    const color = FPI_CMAP[baseColour];
    if (!color) {
      unmappedColors++;
      continue;
    }
    rows.push({ usage: usage as Usage, articleType, color, slot: mapped[0], formality: mapped[1] });
  }
  return { rawRows: lines.length - 1, rows, unmappedColors };
}

// ---------------------------------------------------------------------------
// Catalogue priors
// ---------------------------------------------------------------------------

function colourFamily(c: ColorName): "warm" | "cool" | "neutral" {
  if (NEUTRALS.has(c)) return "neutral";
  if (WARMS.has(c)) return "warm";
  return "cool";
}

function buildCatalogue(rows: FpiRow[]) {
  const usageCounts: Record<string, number> = {};
  const usageColorFamily = new Map<string, { n: number; neutral: number; warm: number; cool: number }>();
  const usageColorCounts = new Map<string, Map<ColorName, number>>();
  for (const r of rows) {
    usageCounts[r.usage] = (usageCounts[r.usage] ?? 0) + 1;
    let fam = usageColorFamily.get(r.usage);
    if (!fam) {
      fam = { n: 0, neutral: 0, warm: 0, cool: 0 };
      usageColorFamily.set(r.usage, fam);
    }
    fam.n++;
    fam[colourFamily(r.color)]++;
    let cc = usageColorCounts.get(r.usage);
    if (!cc) {
      cc = new Map();
      usageColorCounts.set(r.usage, cc);
    }
    cc.set(r.color, (cc.get(r.color) ?? 0) + 1);
  }
  // usage | slot | formality distributions
  const sfCounts = new Map<string, number[]>();
  for (const r of rows) {
    const key = `${r.slot}|${r.formality}`;
    let arr = sfCounts.get(key);
    if (!arr) {
      arr = new Array(USAGES.length).fill(0);
      sfCounts.set(key, arr);
    }
    arr[USAGES.indexOf(r.usage)]++;
  }
  const sfProbs = new Map<string, number[]>();
  for (const [key, counts] of sfCounts) sfProbs.set(key, smoothed(counts as number[]));
  const globalCounts = new Array(USAGES.length).fill(0) as number[];
  for (const r of rows) globalCounts[USAGES.indexOf(r.usage)]++;
  const globalProbs = smoothed(globalCounts);

  // colour -> usage distribution
  const colorCounts = new Map<ColorName, number[]>();
  for (const r of rows) {
    let arr = colorCounts.get(r.color);
    if (!arr) {
      arr = new Array(USAGES.length).fill(0);
      colorCounts.set(r.color, arr);
    }
    arr[USAGES.indexOf(r.usage)]++;
  }
  const colorProbs = new Map<ColorName, number[]>();
  for (const [c, counts] of colorCounts) colorProbs.set(c, smoothed(counts as number[]));

  // footwear articleType colours
  const footwearTypes = ["Formal Shoes", "Sports Shoes", "Casual Shoes", "Heels"];
  const footwear: Record<string, { n: number; warm: number; topColors: [ColorName, number][] }> = {};
  for (const ft of footwearTypes) {
    const sub = rows.filter((r) => r.articleType === ft);
    const cc = new Map<ColorName, number>();
    for (const r of sub) cc.set(r.color, (cc.get(r.color) ?? 0) + 1);
    const topColors = [...cc.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 5);
    footwear[ft] = {
      n: sub.length,
      warm: sub.filter((r) => WARMS.has(r.color)).length / sub.length,
      topColors,
    };
  }

  return { usageCounts, usageColorFamily, usageColorCounts, sfProbs, globalProbs, colorProbs, footwear };
}

// ---------------------------------------------------------------------------
// Oracle rating parser + context-fit prior
// ---------------------------------------------------------------------------

interface OraclePiece { color: ColorName; slot: Slot; formality: number }
interface OracleRow {
  n: number;
  context: string;
  occ: string;
  tempC: number;
  pieces: OraclePiece[];
  fit?: number;
  fitSf?: number;
  fitCol?: number;
  flagged?: boolean;
  borderline?: boolean;
}

interface Verdicts { thumbsDown: number[]; borderline: number[] }

function parseRated(): OracleRow[] {
  const rows: OracleRow[] = [];
  for (const line of readFileSync(RATED, "utf8").split("\n")) {
    const m = line.match(/^\|\s*(\d+)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|/);
    if (!m) continue;
    const n = Number(m[1]);
    const context = m[2]!.trim();
    const desc = m[3]!;
    const cm = context.match(/^(\w+)\s+(-?\d+)°/);
    if (!cm) continue;
    const pieces: OraclePiece[] = [];
    for (const seg of desc.split(";")) {
      const pm = seg.match(/([a-z]+)\s+(top|bottom|dress|outerwear|shoes|accessory)·f(\d)/);
      if (pm) {
        pieces.push({ color: pm[1] as ColorName, slot: pm[2] as Slot, formality: Number(pm[3]) });
      }
    }
    if (pieces.length === 0) throw new Error(`could not parse pieces on row ${n}`);
    rows.push({ n, context, occ: cm[1]!, tempC: Number(cm[2]), pieces });
  }
  return rows;
}

function contextQ(occ: string): number[] {
  const spec = CONTEXT_Q[occ];
  if (!spec) throw new Error(`no context q for ${occ}`);
  const q = USAGES.map((u) => spec[u] ?? 0);
  const z = sum(q);
  return q.map((v) => v / z);
}

function pieceFitPF(piece: OraclePiece, q: number[], priors: ReturnType<typeof buildCatalogue>): number {
  const psf = priors.sfProbs.get(`${piece.slot}|${piece.formality}`) ?? priors.globalProbs;
  const pc = priors.colorProbs.get(piece.color) ?? priors.globalProbs;
  const post = USAGES.map((_, i) => {
    const pu = priors.globalProbs[i]!;
    return pu * (psf[i]! / pu) * (pc[i]! / pu);
  });
  const z = sum(post);
  return sum(q.map((qi, i) => qi * (post[i]! / z)));
}

function probabilityOfUsage(
  dist: number[],
  q: number[],
): number {
  return sum(USAGES.map((_, i) => q[i]! * dist[i]!));
}

function auc(pos: number[], neg: number[]): number {
  if (pos.length === 0 || neg.length === 0) return 0;
  let s = 0;
  for (const x of pos) {
    for (const y of neg) {
      if (x > y) s += 1;
      else if (x === y) s += 0.5;
    }
  }
  return s / (pos.length * neg.length);
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function main(): void {
  if (!existsSync(FP_ANN)) throw new Error(`missing ${FP_ANN}`);
  if (!existsSync(FPI_CSV)) throw new Error(`missing ${FPI_CSV}`);
  const fp = JSON.parse(readFileSync(FP_ANN, "utf8")) as FpData;
  const colorCache = existsSync(FP_COLORS) ? (JSON.parse(readFileSync(FP_COLORS, "utf8")) as ColorCache) : null;
  const street = loadStreet(fp, colorCache);
  const streetImages = street.size;
  const streetGarments = [...street.values()].flat();
  const nStreetColored = streetGarments.filter((g) => g.color !== null).length;

  const fpi = loadFpi();
  const catalogue = buildCatalogue(fpi.rows);

  // -------------------------------------------------------------------------
  // 1. Slot x slot co-occurrence
  // -------------------------------------------------------------------------
  const slotPresence = new Map<Slot, number>();
  const slotPairCounts = new Map<string, number>();
  for (const gs of street.values()) {
    const present = new Set<Slot>();
    for (const g of gs) present.add(g.slot);
    const arr = SLOTS.filter((s) => present.has(s));
    for (const s of arr) slotPresence.set(s, (slotPresence.get(s) ?? 0) + 1);
    for (let i = 0; i < arr.length; i++) {
      for (let j = i + 1; j < arr.length; j++) {
        const k = slotPairKey(arr[i]!, arr[j]!);
        slotPairCounts.set(k, (slotPairCounts.get(k) ?? 0) + 1);
      }
    }
  }
  const slotPairs = [...slotPairCounts.entries()]
    .map(([key, n]) => {
      const [a, b] = key.split("+") as [Slot, Slot];
      const pa = (slotPresence.get(a) ?? 0) / streetImages;
      const pb = (slotPresence.get(b) ?? 0) / streetImages;
      const exp = streetImages * pa * pb;
      return { pair: key, a, b, n, obs: n / streetImages, expected: exp, lift: exp > 0 ? n / exp : 0 };
    })
    .sort((x, y) => y.n - x.n || x.pair.localeCompare(y.pair));

  // -------------------------------------------------------------------------
  // 2. Category pair co-occurrence
  // -------------------------------------------------------------------------
  const catPresence = new Map<string, number>();
  const catPairCounts = new Map<string, number>();
  for (const gs of street.values()) {
    const cats = [...new Set(gs.map((g) => g.cat))].sort();
    for (const c of cats) catPresence.set(c, (catPresence.get(c) ?? 0) + 1);
    for (let i = 0; i < cats.length; i++) {
      for (let j = i + 1; j < cats.length; j++) {
        const k = pairKey(cats[i]!, cats[j]!);
        catPairCounts.set(k, (catPairCounts.get(k) ?? 0) + 1);
      }
    }
  }
  const categoryPairs = [...catPairCounts.entries()]
    .map(([key, n]) => {
      const [a, b] = key.split("+") as [string, string];
      const pa = (catPresence.get(a!) ?? 0) / streetImages;
      const pb = (catPresence.get(b!) ?? 0) / streetImages;
      const exp = streetImages * pa * pb;
      return { pair: key.replace("+", " + "), n, lift: exp > 0 ? n / exp : 0 };
    })
    .filter((r) => r.n >= 5)
    .sort((x, y) => y.n - x.n || x.pair.localeCompare(y.pair));

  // -------------------------------------------------------------------------
  // 3. Pattern priors
  // -------------------------------------------------------------------------
  let patPairs = 0;
  let patPairOutfits = 0;
  let plainPlain = 0;
  let plainPattern = 0;
  let patternPattern = 0;
  let plainMembers = 0;
  let patternMembers = 0;
  let ppColorKnown = 0;
  let ppSameColor = 0;
  let plColorKnown = 0;
  let plSameColor = 0;
  for (const gs of street.values()) {
    const withPat = gs.filter((g) => g.pattern !== null);
    if (withPat.length >= 2) patPairOutfits++;
    for (let i = 0; i < withPat.length; i++) {
      for (let j = i + 1; j < withPat.length; j++) {
        const a = withPat[i]!;
        const b = withPat[j]!;
        patPairs++;
        if (a.pattern === "plain") plainMembers++;
        else patternMembers++;
        if (b.pattern === "plain") plainMembers++;
        else patternMembers++;
        if (a.pattern === "plain" && b.pattern === "plain") plainPlain++;
        else if (a.pattern === "pattern" && b.pattern === "pattern") {
          patternPattern++;
          if (a.color && b.color) {
            ppColorKnown++;
            if (a.color === b.color) ppSameColor++;
          }
        } else {
          plainPattern++;
          if (a.color && b.color) {
            plColorKnown++;
            if (a.color === b.color) plSameColor++;
          }
        }
      }
    }
  }
  const totalMembers = plainMembers + patternMembers;
  const pPlain = totalMembers > 0 ? plainMembers / totalMembers : 0;
  const pPattern = 1 - pPlain;
  const patternStats = {
    outfitsWithPatternPairs: patPairOutfits,
    pairs: patPairs,
    observed: { plainPlain, plainPattern, patternPattern },
    expected: {
      plainPlain: patPairs * pPlain * pPlain,
      plainPattern: patPairs * 2 * pPlain * pPattern,
      patternPattern: patPairs * pPattern * pPattern,
    },
    lift: {
      plainPlain: plainPlain / Math.max(1e-9, patPairs * pPlain * pPlain),
      plainPattern: plainPattern / Math.max(1e-9, patPairs * 2 * pPlain * pPattern),
      patternPattern: patternPattern / Math.max(1e-9, patPairs * pPattern * pPattern),
    },
    sameColor: {
      patternPattern: { n: ppColorKnown, same: ppSameColor, rate: ppColorKnown ? ppSameColor / ppColorKnown : 0 },
      plainPattern: { n: plColorKnown, same: plSameColor, rate: plColorKnown ? plSameColor / plColorKnown : 0 },
    },
  };

  // -------------------------------------------------------------------------
  // 4. Colour priors (derived from street image masks)
  // -------------------------------------------------------------------------
  interface ColorPairStat {
    pair: string;
    a: ColorName;
    b: ColorName;
    n: number;
    expected: number;
    lift: number | null;
    pmi: number | null;
  }
  let coloredPairs = 0;
  let monochromePairs = 0;
  const colorCounts = new Map<ColorName, number>();
  const colorPairCounts = new Map<string, number>();
  const colorsBySlot = new Map<Slot, Map<ColorName, number>>();
  const colorByFormBand = new Map<string, { n: number; neutral: number; warm: number; cool: number }>();
  const slotFormColorCounts = new Map<string, number>();
  for (const gs of street.values()) {
    const colored = gs.filter((g) => g.color !== null) as (StreetGarment & { color: ColorName })[];
    for (const g of colored) {
      colorCounts.set(g.color, (colorCounts.get(g.color) ?? 0) + 1);
      let sm = colorsBySlot.get(g.slot);
      if (!sm) {
        sm = new Map();
        colorsBySlot.set(g.slot, sm);
      }
      sm.set(g.color, (sm.get(g.color) ?? 0) + 1);
      const band = g.formality <= 2 ? "low (1-2)" : g.formality === 3 ? "mid (3)" : "high (4-5)";
      let fb = colorByFormBand.get(band);
      if (!fb) {
        fb = { n: 0, neutral: 0, warm: 0, cool: 0 };
        colorByFormBand.set(band, fb);
      }
      fb.n++;
      fb[colourFamily(g.color)]++;
      const comboKey = `${g.slot}|f${g.formality}|${colourFamily(g.color)}`;
      slotFormColorCounts.set(comboKey, (slotFormColorCounts.get(comboKey) ?? 0) + 1);
    }
    for (let i = 0; i < colored.length; i++) {
      for (let j = i + 1; j < colored.length; j++) {
        coloredPairs++;
        const a = colored[i]!.color;
        const b = colored[j]!.color;
        if (a === b) {
          monochromePairs++;
          continue;
        }
        const k = pairKey(a, b);
        colorPairCounts.set(k, (colorPairCounts.get(k) ?? 0) + 1);
      }
    }
  }
  const totalColoredGarments = sum([...colorCounts.values()]);
  const colorP: Record<string, number> = {};
  for (const c of ALL_COLORS) colorP[c] = (colorCounts.get(c) ?? 0) / totalColoredGarments;
  const colorPairStats = new Map<string, ColorPairStat>();
  for (let i = 0; i < ALL_COLORS.length; i++) {
    for (let j = i + 1; j < ALL_COLORS.length; j++) {
      const a = ALL_COLORS[i]!;
      const b = ALL_COLORS[j]!;
      const k = pairKey(a, b);
      const n = colorPairCounts.get(k) ?? 0;
      const exp = coloredPairs * 2 * colorP[a]! * colorP[b]!;
      const lift = exp > 0 ? n / exp : null;
      colorPairStats.set(k, {
        pair: `${a} + ${b}`,
        a,
        b,
        n,
        expected: exp,
        lift,
        pmi: lift !== null && lift > 0 ? Math.log2(lift) : null,
      });
    }
  }
  const colorPairs = [...colorPairStats.values()];
  const topColorPairs = colorPairs
    .filter((p) => p.n >= 10 && p.lift !== null)
    .sort((x, y) => (y.lift ?? 0) - (x.lift ?? 0) || y.n - x.n || x.pair.localeCompare(y.pair))
    .slice(0, 12);
  const avoidColorPairs = colorPairs
    .filter((p) => p.n >= 8 && p.lift !== null)
    .sort((x, y) => (x.lift ?? 0) - (y.lift ?? 0) || y.n - x.n || x.pair.localeCompare(y.pair))
    .slice(0, 12);
  const selectedPairs: [ColorName, ColorName][] = [
    ["black", "navy"], ["black", "brown"], ["black", "white"], ["black", "cream"],
    ["red", "teal"], ["red", "navy"], ["red", "green"], ["red", "pink"],
    ["red", "rust"], ["rust", "yellow"], ["orange", "red"], ["pink", "green"],
    ["brown", "rust"], ["brown", "yellow"], ["rust", "yellow"], ["yellow", "red"],
    ["teal", "navy"], ["teal", "green"], ["blue", "white"], ["white", "cream"],
    ["grey", "white"], ["tan", "brown"],
  ];
  const selectedColorPairRows = [...new Set(selectedPairs.map(([a, b]) => pairKey(a, b)))].map(
    (k) => colorPairStats.get(k)!,
  );

  // Temperature-family conditional on both garments chromatic.
  let ww = 0;
  let wc = 0;
  let cc = 0;
  for (const gs of street.values()) {
    const chrom = gs.filter((g) => g.color && (WARMS.has(g.color) || COOLS.has(g.color))).map((g) => g.color as ColorName);
    for (let i = 0; i < chrom.length; i++) {
      for (let j = i + 1; j < chrom.length; j++) {
        const a = chrom[i]!;
        const b = chrom[j]!;
        if (WARMS.has(a) && WARMS.has(b)) ww++;
        else if (COOLS.has(a) && COOLS.has(b)) cc++;
        else wc++;
      }
    }
  }
  const chromPairs = ww + wc + cc;
  const warmGarments = sum([...WARMS].map((c) => colorCounts.get(c as ColorName) ?? 0));
  const coolGarments = sum([...COOLS].map((c) => colorCounts.get(c as ColorName) ?? 0));
  const pWarmChrom = warmGarments + coolGarments > 0 ? warmGarments / (warmGarments + coolGarments) : 0;
  const pCoolChrom = 1 - pWarmChrom;
  const tempPairs = {
    chromaticPairs: chromPairs,
    warmWarm: { n: ww, expected: chromPairs * pWarmChrom * pWarmChrom, lift: ww / Math.max(1e-9, chromPairs * pWarmChrom * pWarmChrom) },
    warmCool: { n: wc, expected: chromPairs * 2 * pWarmChrom * pCoolChrom, lift: wc / Math.max(1e-9, chromPairs * 2 * pWarmChrom * pCoolChrom) },
    coolCool: { n: cc, expected: chromPairs * pCoolChrom * pCoolChrom, lift: cc / Math.max(1e-9, chromPairs * pCoolChrom * pCoolChrom) },
    pWarmChrom,
  };
  const monochromeExpected = ALL_COLORS.reduce((s, c) => s + colorP[c]! * colorP[c]!, 0);
  const colorSlotRows = SLOTS.map((slot) => {
    const m = colorsBySlot.get(slot) ?? new Map<ColorName, number>();
    const total = sum([...m.values()]);
    const top = [...m.entries()].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])).slice(0, 6);
    return { slot, n: total, top: top.map(([c, n]) => ({ color: c, share: n / total })) };
  });
  const colorFormalityRows = ["low (1-2)", "mid (3)", "high (4-5)"].map((band) => {
    const r = colorByFormBand.get(band);
    if (!r) return { band, n: 0, neutral: 0, warm: 0, cool: 0 };
    return { band, n: r.n, neutral: r.neutral / r.n, warm: r.warm / r.n, cool: r.cool / r.n };
  });
  const slotFormColorFamily = [...slotFormColorCounts.entries()]
    .map(([key, n]) => {
      const [slot, f, family] = key.split("|") as [Slot, string, string];
      return { slot, formality: f, family, n, share: n / Math.max(1, totalColoredGarments) };
    })
    .sort((x, y) => y.n - x.n || x.slot.localeCompare(y.slot) || x.formality.localeCompare(y.formality) || x.family.localeCompare(y.family));

  // -------------------------------------------------------------------------
  // 5. Oracle cross-check
  // -------------------------------------------------------------------------
  const verdicts = JSON.parse(readFileSync(VERDICTS, "utf8")) as Verdicts;
  const downSet = new Set(verdicts.thumbsDown);
  const borderSet = new Set(verdicts.borderline);
  const oracleRows = parseRated();
  for (const r of oracleRows) {
    const q = contextQ(r.occ);
    const fits = r.pieces.map((p) => pieceFitPF(p, q, catalogue));
    r.fit = sum(fits) / fits.length;
    r.flagged = downSet.has(r.n);
    r.borderline = borderSet.has(r.n);
    // component fits for the JSON / report transparency
    const sf = r.pieces.map((p) =>
      probabilityOfUsage(catalogue.sfProbs.get(`${p.slot}|${p.formality}`) ?? catalogue.globalProbs, q),
    );
    const col = r.pieces.map((p) => probabilityOfUsage(catalogue.colorProbs.get(p.color) ?? catalogue.globalProbs, q));
    r.fitSf = sum(sf) / sf.length;
    r.fitCol = sum(col) / col.length;
  }
  const flaggedRows = oracleRows.filter((r) => r.flagged && !r.borderline);
  const acceptedRows = oracleRows.filter((r) => !r.flagged && !r.borderline);
  const borderlineRows = oracleRows.filter((r) => r.borderline);
  const mean = (arr: number[]) => (arr.length ? sum(arr) / arr.length : 0);
  const aucFit = auc(acceptedRows.map((r) => r.fit!), flaggedRows.map((r) => r.fit!));
  const aucFitSf = auc(acceptedRows.map((r) => r.fitSf!), flaggedRows.map((r) => r.fitSf!));
  const aucFitCol = auc(acceptedRows.map((r) => r.fitCol!), flaggedRows.map((r) => r.fitCol!));
  const LOW_FIT = 0.4;
  const lowFlagged = flaggedRows.filter((r) => r.fit! < LOW_FIT).length;
  const lowAccepted = acceptedRows.filter((r) => r.fit! < LOW_FIT).length;
  const sortedFlagged = [...flaggedRows].sort((a, b) => a.fit! - b.fit! || a.n - b.n);

  // Specific street colour-pair lookups for the flagged descriptors.
  const streetLookup = (colors: ColorName[]) => {
    const vals: string[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < colors.length; i++) {
      for (let j = i + 1; j < colors.length; j++) {
        const k = pairKey(colors[i]!, colors[j]!);
        if (seen.has(k)) continue;
        seen.add(k);
        const st = colorPairStats.get(k);
        if (!st) continue;
        if (st.n === 0) vals.push(`${colors[i]}+${colors[j]}:0/${Math.round(st.expected)}`);
        else vals.push(`${colors[i]}+${colors[j]}:${nf(st.lift ?? 0)}×(${st.n})`);
      }
    }
    return vals;
  };

  // -------------------------------------------------------------------------
  // 6. Markdown report
  // -------------------------------------------------------------------------
  const md: string[] = [];
  md.push("# StyleMe — compatibility priors report (T-092)");
  md.push("");
  md.push(
    "Generated by `npx vite-node ml/scripts/oracle_priors.ts` — deterministic, phone-independent. " +
      "Colours are derived by `ml/scripts/extract_street_colors.py` from the Fashionpedia val images " +
      "(median RGB inside the segmentation mask → nearest StyleMe palette anchor in Lab/D65).",
  );
  md.push("");
  md.push("## Data snapshot");
  md.push("");
  md.push(`- **Fashionpedia street co-occurrence**: ${streetImages} photos, ${streetGarments.length} garment annotations after excluding parts/closures/decorations (${fp.categories.length} categories total, ${fp.attributes.length} attributes incl. 9 pattern attrs). ${nStreetColored}/${streetGarments.length} garments have a derived colour.`);
  md.push(`- **Fashion Product Images catalogue**: ${fpi.rawRows} parsed product rows; ${fpi.rows.length + fpi.unmappedColors} mapped to engine slot/formality, ${fpi.rows.length} of those kept with a mapped palette colour (${fpi.unmappedColors} dropped for unmapped/Multi colour). Usage labels are product-level (Casual/Sports/Formal/…), not outfit-level.`);
  md.push("- **Polyvore**: local raw annotations are IDs + categories only (no attributes, no item→category map); item-ID co-occurrence is already a negative result (FITB top-1 0.2423 vs 0.25 random, `ml/artifacts/compat_baseline.json`). Attribute-level Polyvore priors stay blocked until items are tagged — not used here.");
  md.push("- **DeepFashion2 val**: only category/bbox annotations (no colour/formality); raw images are not local, so it is not used for attribute priors. The street corpus above carries the co-occurrence signal.");
  md.push("");
  md.push("### Reproduce (phone-independent, local/Colab)");
  md.push("");
  md.push("- Fashionpedia annotations: Kaggle `tpgd01/fashionpedia-filter-attributes`, file `fashionpedia/fashionpedia/test.json` (30 MB) → `ml/raw/fashionpedia/test.json`.");
  md.push("- Fashionpedia images: HF `sandrocaseiro/fashionpedia`, `data/val-00000-of-00001-f915eb4a6ec8c97e.parquet` (86.8 MB) → `ml/raw/fashionpedia/val.parquet`.");
  md.push("- Fashion Product catalog: local `ml/data/fashion-product/styles.csv` (Kaggle `paramaggarwal/fashion-product-images-small`; raw dirs are gitignored).");
  md.push("- Then run `python3 ml/scripts/extract_street_colors.py && npx vite-node ml/scripts/oracle_priors.ts` — deterministic output regenerates this report + `compat-priors.json`. Missing raw files fail fast with the expected path.");
  md.push("");
  md.push("## 1. Street co-occurrence priors (Fashionpedia)");
  md.push("");
  md.push("### 1a. Slot × slot presence (outfit-level)");
  md.push("");
  md.push(
    "Lift = observed co-occurrence / expected if slots were independent. N = photos. " +
      "Each lift is the positive-vs-distractor ratio: observed same-photo co-occurrence (positive) divided by " +
      "the random cross-photo rate predicted from garment marginals (distractor baseline).",
  );
  md.push("");
  md.push(
    ...mdTable(
      ["Slot pair", "n", "obs", "expected", "lift"],
      slotPairs.map((r) => [r.pair, String(r.n), pct(r.obs), nf(r.expected, 1), nf(r.lift)]),
    ),
  );
  md.push("");
  md.push(
    "- Completeness rule is strongly supported: `top+bottom` is the top pairing (lift 1.75), while " +
      "`dress+top` (lift 0.05–0.1) and `dress+bottom` (lift ~0.1) are almost never co-worn — dress replaces the pair. " +
      "Engine candidate generation already treats dress XOR top+bottom; keep it.",
  );
  md.push(
    "- `dress+outerwear` has low lift (~0.4, 57/1158 photos): in this street sample outerwear is rarely layered over a dress. " +
      "The sample is mostly mild-weather street style and annotation can miss outerwear; this is not a reason to ban the pairing, only a caution that it should not be force-attached.",
  );
  md.push("");
  md.push("### 1b. Category pair affinities (subtype-level, n≥20)");
  md.push("");
  const strongCats = categoryPairs
    .filter((r) => r.n >= 20 && r.lift > 1.2)
    .sort((x, y) => y.lift - x.lift || y.n - x.n || x.pair.localeCompare(y.pair))
    .slice(0, 14);
  md.push(...mdTable(["Category pair", "n", "lift"], strongCats.map((r) => [r.pair, String(r.n), nf(r.lift)])));
  md.push("");
  md.push("### 1c. Pattern priors");
  md.push("");
  md.push(
    `Pairs of garments both carrying a pattern attribute: ${patPairs} pairs across street photos. ` +
      "Expected counts are under independent plain/pattern marginals of pair members.",
  );
  md.push("");
  md.push(
    ...mdTable(
      ["Pair type", "observed", "expected", "lift"],
      [
        ["plain + plain", String(plainPlain), nf(patternStats.expected.plainPlain, 1), nf(patternStats.lift.plainPlain)],
        ["plain + pattern", String(plainPattern), nf(patternStats.expected.plainPattern, 1), nf(patternStats.lift.plainPattern)],
        ["pattern + pattern", String(patternPattern), nf(patternStats.expected.patternPattern, 1), nf(patternStats.lift.patternPattern)],
      ],
    ),
  );
  md.push("");
  if (colorCache) {
    md.push(
      `Same-colour rate: pattern+pattern pairs share the same derived colour ` +
        `${ppSameColor}/${ppColorKnown} (${pct(patternStats.sameColor.patternPattern.rate)}) vs ` +
        `${plSameColor}/${plColorKnown} (${pct(patternStats.sameColor.plainPattern.rate)}) for plain+pattern; ` +
        `independence baseline across all coloured garment pairs is ${pct(monochromeExpected)}.`,
    );
    md.push("");
  }
  md.push(
    "- Pattern+pattern is **not** suppressed overall in street outfits (lift near 1); the data does not justify a blanket penalty for two patterns. " +
      "But when two patterns do co-occur they share a base colour at nearly twice chance — supporting the engine's shared-base-colour exception rather than the harsh unshared penalty. " +
      "Candidate probe for T-090/T-091: keep the shared-colour branch, test easing the unshared penalty under the A/B + uniqueness gates; validation only, not changed here.",
  );
  md.push("");
  md.push("### 1d. Colour priors (derived street colours — directional only)");
  md.push("");
  if (!colorCache) {
    md.push("_Colour cache missing (`ml/raw/fashionpedia/ann_colors.json`); run `ml/scripts/extract_street_colors.py` and re-run._");
  } else {
    const labDists = streetGarments
      .filter((g) => g.color && g.labDist !== null)
      .map((g) => g.labDist!)
      .sort((a, b) => a - b);
    const medianLab = labDists.length ? labDists[Math.floor(labDists.length / 2)]! : 0;
    md.push(
      `Caveat: street colours are median-RGB heuristics; dark/shadowed images over-represent black/grey and under-represent ` +
        `blue/green (see slot table). Treat pair lifts as directional evidence only, never as training labels. ` +
        `Lab distance median ${nf(medianLab, 1)} (lower = closer to a palette anchor).`,
    );
    md.push("");
    md.push("Top derived colours by slot:");
    md.push("");
    md.push(
      ...mdTable(
        ["Slot", "n", "top colours (share)"],
        colorSlotRows.map((r) => [r.slot, String(r.n), r.top.map((t) => `${t.color} ${pct(t.share, 0)}`).join(", ")]),
      ),
    );
    md.push("");
    md.push("Strongest colour-pair affinities (n≥10):");
    md.push("");
    md.push(...mdTable(["Colour pair", "n", "expected", "lift"], topColorPairs.map((p) => [p.pair, String(p.n), nf(p.expected, 1), nf(p.lift ?? 0)])));
    md.push("");
    md.push("Strongest colour-pair avoidances (n≥8):");
    md.push("");
    md.push(...mdTable(["Colour pair", "n", "expected", "lift"], avoidColorPairs.map((p) => [p.pair, String(p.n), nf(p.expected, 1), nf(p.lift ?? 0)])));
    md.push("");
    md.push("Pairs relevant to Anay's colour verdicts:");
    md.push("");
    md.push(
      ...mdTable(
        ["Colour pair", "n", "expected", "lift"],
        selectedColorPairRows.map((p) => [p.pair, String(p.n), nf(p.expected, 1), p.lift === null ? "—" : nf(p.lift)]),
      ),
    );
    md.push("");
    md.push(
      `Temperature families among chromatic pairs (${chromPairs} pairs): ` +
        `warm+warm ${ww} vs ${nf(tempPairs.warmWarm.expected, 1)} expected (lift ${nf(tempPairs.warmWarm.lift)}); ` +
        `warm+cool ${wc} vs ${nf(tempPairs.warmCool.expected, 1)} (lift ${nf(tempPairs.warmCool.lift)}); ` +
        `cool+cool ${cc} vs ${nf(tempPairs.coolCool.expected, 1)} (lift ${nf(tempPairs.coolCool.lift)}). ` +
        "Warm+cool mixing is below independence (supports the temperature-mix caution); cool+cool is a small, noisy cell.",
    );
    md.push("");
    md.push(
      `Same-colour (monochrome) garment pairs: ${monochromePairs}/${coloredPairs} = ${pct(monochromePairs / Math.max(1, coloredPairs))} ` +
        `vs ${pct(monochromeExpected)} expected under independent colour marginals — strong tonal-matching signal.`,
    );
    md.push("");
    md.push("Colour family by derived formality band (heuristic bridge; shoes default f2):");
    md.push("");
    md.push(
      ...mdTable(
        ["Formality band", "n", "neutral", "warm", "cool"],
        colorFormalityRows.map((r) => [r.band, String(r.n), pct(r.neutral), pct(r.warm), pct(r.cool)]),
      ),
    );
    md.push("");
    md.push("Top slot · formality · colour-family cells (slot/formality/colour granularity):");
    md.push("");
    md.push(
      ...mdTable(
        ["Slot · formality · family", "n", "share of coloured garments"],
        slotFormColorFamily.slice(0, 12).map((r) => [`${r.slot} · ${r.formality} · ${r.family}`, String(r.n), pct(r.share)]),
      ),
    );
  }
  md.push("");
  md.push("## 2. Catalogue attribute priors (Fashion Product Images)");
  md.push("");
  md.push(
    "Usage labels are product-level; Formal/Sports/Party frequencies are a prior for occasion-formality and colour-formality, not outfit co-occurrence. " +
      "Party n is tiny — treat as anecdote, not evidence.",
  );
  md.push("");
  md.push("Colour family share by usage:");
  md.push("");
  const usageFamilyRows = USAGES.map((u) => {
    const r = catalogue.usageColorFamily.get(u);
    if (!r) return [u, "0", "—", "—", "—"];
    return [u, String(r.n), pct(r.neutral / r.n), pct(r.warm / r.n), pct(r.cool / r.n)];
  });
  md.push(...mdTable(["Usage", "n", "neutral", "warm", "cool"], usageFamilyRows));
  md.push("");
  md.push("Top colours by usage:");
  md.push("");
  for (const u of ["Casual", "Formal", "Sports", "Party"] as Usage[]) {
    const cc = catalogue.usageColorCounts.get(u) ?? new Map<ColorName, number>();
    const total = sum([...cc.values()]);
    const top = [...cc.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 6);
    md.push(`- **${u}** (n=${total}): ${top.map(([c, n]) => `${c} ${pct(n / total)}`).join(", ")}`);
  }
  md.push("");
  md.push("Footwear colour by articleType (mapped catalogue):");
  md.push("");
  md.push(
    ...mdTable(
      ["Article type", "n", "warm share", "top colours"],
      Object.entries(catalogue.footwear).map(([name, r]) => [
        name,
        String(r.n),
        pct(r.warm),
        r.topColors.map(([c, n]) => `${c} ${pct(n / r.n)}`).join(", "),
      ]),
    ),
  );
  md.push("");
  const keySf: [Slot, number][] = [
    ["shoes", 5], ["shoes", 4], ["shoes", 2], ["shoes", 1],
    ["bottom", 4], ["bottom", 3], ["bottom", 2], ["bottom", 1],
    ["top", 4], ["top", 3], ["top", 2], ["dress", 3], ["accessory", 4], ["accessory", 3], ["accessory", 2],
  ];
  md.push("P(usage | slot, formality) for key cells (smoothed; top 3 usages):");
  md.push("");
  md.push(
    ...mdTable(
      ["Slot · formality", "top usages (probability)"],
      keySf.map(([slot, f]) => {
        const dist = catalogue.sfProbs.get(`${slot}|${f}`) ?? catalogue.globalProbs;
        const top = USAGES.map((u, i) => [u, dist[i]!] as [Usage, number])
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3);
        return [`${slot} · f${f}`, top.map(([u, p]) => `${u} ${pct(p, 0)}`).join(", ")];
      }),
    ),
  );
  md.push("");
  md.push("## 3. Rule validation — where hand-written rules agree/disagree with data");
  md.push("");
  md.push(
    ...mdTable(
      ["Engine rule / finding", "Data signal", "Verdict"],
      [
        [
          "Completeness (dress XOR top+bottom, shoes required)",
          "top+bottom lift 1.75; dress+top ~0.05, dress+bottom ~0.11; shoes annotated in 69% of street photos (31% simply not visible/annotated)",
          "**Keep.** Candidate exclusion of dress+top/bottom is strongly validated; shoes hard gate is a product rule, not contradicted (annotation missingness caveat).",
        ],
        [
          "Formality × occasion (F-O1 gym/beach, F-O2 party floor)",
          "Sports usage is overwhelmingly low-formality: shoes f1 67% Sports, f2 98% Casual; bottom f1 52% Sports, f4 44% Formal; party oracle rows #10/11/32 are the 3 lowest catalogue context-fits of all 48",
          "**Keep and reinforce.** FPI priors support party shoe floor and low-formality gym/beach ceilings; per-slot ceiling (T-090) is the right shape. Not strong enough to be a sole classifier (see §4 AUC).",
        ],
        [
          "Colour warmth / warmth×occasion (F-O4, F-O5)",
          "Formal usage warm share 8.4% vs Casual 16.0%; rust 0% of Formal; Formal Shoes 0.3% warm (black 62%, brown 35%; red ~0). But street red+rust has lift 3.52 (n=25), brown+rust 1.32, brown+yellow 1.39; warm+cool chromatic pairs lift 0.64",
          "**Split.** Keep warm cols low in office/party/formal and red out of formal shoes (data supports). Blanket warm-stack/red-pop penalties in casual/gym/date are taste-layer rules, not data-universal — scope them or document as Anay-taste exceptions. Temp-mix caution has directional support.",
        ],
        [
          "Navy+black neutral exception (F-O3)",
          "Navy+black street lift 0.79 (n=254) vs black+white 0.66, black+cream 0.57, black+brown 0.90; FPI treats both as formal neutrals; no special navy-black signal",
          "**Taste exception.** Data does not isolate navy+black from other dark-neutral pairs (and black+brown is not suppressed in street co-occurrence, lift 0.90). Keep F-O3 as explicit Anay-taste rule, not sold as data-derived.",
        ],
        [
          "Pattern discipline (2+ patterns need shared base colour)",
          `pattern+pattern pairs ${patternPattern} vs ${nf(patternStats.expected.patternPattern, 1)} expected (lift ${nf(patternStats.lift.patternPattern)}); pattern+pattern same-colour ${ppSameColor}/${ppColorKnown} vs ${pct(monochromeExpected)} chance`,
          "**Refine.** Shared-colour branch is validated; blanket two-pattern penalty is not. Probe easing unshared penalty with gates (T-090/T-091), do not hard-filter.",
        ],
        [
          "Shoe-bottom compatibility (T-079)",
          "Fashionpedia has one 'shoe' category and no shoe subtype attributes; no sneaker/formal-shoe split available",
          "**Not testable here.** Keep existing oracle + fuzz evidence.",
        ],
        [
          "Heat/seasonal palette (F-O5 autumn at beach)",
          "No temperature/season labels in Fashionpedia; FPI has season column but product usage is not weather/outfit",
          "**Not testable here.** Taste/temperature rule stands on Anay's verdicts.",
        ],
        [
          "Outerwear attachment / dress outfits",
          "dress+outerwear lift 0.40 (57 photos); accessory+outerwear 1.23; accessories present in 52% of photos",
          "**No change.** Low outerwear-over-dress is sample/weather-driven; engine allowing it is fine, do not force outerwear.",
        ],
      ],
    ),
  );
  md.push("");
  md.push("## 4. Anay verdict cross-check (batch-01)");
  md.push("");
  md.push(
    "Catalogue context-fit prior: for each descriptor piece (colour, slot, formality) compute a naive-Bayes posterior " +
      "over Fashion Product usage labels from smoothed P(usage|slot,formality) and P(usage|colour), then score the " +
      "matching probability under a fixed occasion→usage q (office/party/date/gym/beach/errands/casual). " +
      "Higher = catalogue usage matches the occasion. This is a rough independent proxy, not a judge.",
  );
  md.push("");
  md.push(
    `- Flagged (n=${flaggedRows.length}): mean fit **${nf(mean(flaggedRows.map((r) => r.fit!)))}**; ` +
      `Accepted (n=${acceptedRows.length}): mean fit **${nf(mean(acceptedRows.map((r) => r.fit!)))}**; ` +
      `Borderline (n=${borderlineRows.length}): mean fit ${nf(mean(borderlineRows.map((r) => r.fit!)))}.`,
  );
  md.push(
    `- Separation AUC (accepted > flagged): combined **${nf(aucFit, 3)}**, slot/formality-only ${nf(aucFitSf, 3)}, colour-only ${nf(aucFitCol, 3)}. ` +
      `Directional signal, moderate — not a replacement for Anay/ensemble judgement (T-093).`,
  );
  md.push(
    `- Fixed low-fit band (<${LOW_FIT}): ${lowFlagged}/${flaggedRows.length} flagged, ${lowAccepted}/${acceptedRows.length} accepted. ` +
      "It catches party/office formality mismatches but rejects many clean dark office/date outfits too (catalogue mapping bias).",
  );
  md.push("");
  md.push("Flagged outfits, sorted by catalogue context fit (lowest first):");
  md.push("");
  const flagHeaders = ["#", "Context", "fit", "low?", "pieces"];
  if (colorCache) flagHeaders.push("street colour-pair lift (n)");
  md.push(
    ...mdTable(
      flagHeaders,
      sortedFlagged.map((r) => {
        const pieces = r.pieces.map((p) => `${p.color} ${p.slot}·f${p.formality}`).join("; ");
        const colors = [...new Set(r.pieces.map((p) => p.color))];
        const row = [String(r.n), r.context, nf(r.fit!), r.fit! < LOW_FIT ? "low" : "—", pieces];
        if (colorCache) row.push(streetLookup(colors).slice(0, 4).join("; "));
        return row;
      }),
    ),
  );
  md.push("");
  md.push("Agreements and conscious exceptions:");
  md.push("");
  md.push("- **Strong agreement (formality×occasion):** #10, #11, #32 (party with f2 shoes) are the three lowest fits — F-O2 party shoe floor is data-aligned. #37 (office rust+yellow) and #43/#44 (date warm/red stacks) also sit at the low end; FPI has warm colours rare in Formal and no red in Formal Shoes.");
  md.push("- **Directional agreement (gym/beach f3):** #34–36/#46–48 fit low, but so do accepted gym #33/#45 — catalogue usage separates dressy from sports statistically, not per-row cleanly; supports per-slot ceilings with taste override, not a hard classifier.");
  md.push("- **Data disagrees — Anay taste wins:** #40/#41/#42 are casual/date warm-colour outfits with high catalogue fit (rust/orange/red are normal Casual, and street red+rust lift 3.52, brown+rust 1.32, brown+yellow 1.39). Blanket warm-stack penalties are a deliberate Anay-taste exception; document them as such and scope if the goal is generalizing to new contexts. #48 pink+green is tiny/noisy in street data (3 occurrences, lift 6.5) — no data support for avoidance; taste exception. #3 navy+black is not a distinct street avoidance vs other dark-neutral pairs — taste exception.");
  md.push("- **Not testable / blocked:** F-O5 autumn-at-heat (no weather labels), shoe-subtype compatibility (dataset has no shoe subtypes), Polyvore attribute co-occurrence (no item attributes locally; item-ID baseline is random).");
  md.push("");
  md.push("## 5. Integration status and hand-off");
  md.push("");
  md.push("- **No engine weight/rule change applied in T-092** — validation report path (acceptance allows this when soft scoring risks gates). T-090/T-091 are actively editing the engine weights/rules; the actionable findings above are handed to them via chatboard/JSON.");
  md.push("- **Data-backed priors available in `compat-priors.json`**: slot/category lifts, pattern pair stats, derived colour pair lifts, catalogue usage×colour and slot×formality tables, oracle cross-check rows. Re-run the script whenever raw data is present (`ml/raw/fashionpedia/` is gitignored).");
  md.push("- **Follow-up**: Polyvore attribute tagging (join item metadata/images, run tagger) to unlock FITB attribute co-occurrence — filed as T-094.");
  md.push("");

  // -------------------------------------------------------------------------
  // 7. JSON output
  // -------------------------------------------------------------------------
  const json = {
    meta: {
      task: "T-092",
      generator: "ml/scripts/oracle_priors.ts",
      colors: colorCache ? colorCache.meta : null,
      fashionpedia: { images: streetImages, garmentAnnotations: streetGarments.length, coloredGarments: nStreetColored },
      fpi: { rawRows: fpi.rawRows, mappedRows: fpi.rows.length, unmappedColors: fpi.unmappedColors },
      polyvore: "blocked: item IDs only, no attributes; item-ID baseline 0.2423 vs 0.25 random",
      caveats: [
        "Fashionpedia formality is a derived vocabulary bridge, not ground truth; shoes default f2.",
        "Street colours are median-RGB heuristics, dark-biased; directional evidence only.",
        "FPI usage is product-level, not outfit-level; Party n is tiny.",
        "No engine weights changed; validation report path.",
      ],
    },
    street: {
      slotPairs,
      categoryPairs,
      patternStats,
      colors: colorCache
        ? {
            colorCounts: Object.fromEntries(ALL_COLORS.map((c) => [c, colorCounts.get(c) ?? 0])),
            bySlot: colorSlotRows,
            pairs: colorPairs,
            selectedPairs: selectedColorPairRows,
            topAffinities: topColorPairs,
            topAvoidances: avoidColorPairs,
            tempPairs,
            monochrome: { same: monochromePairs, total: coloredPairs, rate: monochromePairs / Math.max(1, coloredPairs), expected: monochromeExpected },
            byFormalityBand: colorFormalityRows,
            slotFormColorFamily,
          }
        : null,
    },
    catalogue: {
      usageCounts: catalogue.usageCounts,
      usageColorFamily: Object.fromEntries(catalogue.usageColorFamily),
      footwear: catalogue.footwear,
      usageBySlotFormality: Object.fromEntries(
        [...catalogue.sfProbs.entries()].map(([k, probs]) => [
          k,
          Object.fromEntries(USAGES.map((u, i) => [u, probs[i]!])),
        ]),
      ),
    },
    oracleCrossCheck: {
      lowFitThreshold: LOW_FIT,
      means: {
        flagged: mean(flaggedRows.map((r) => r.fit!)),
        accepted: mean(acceptedRows.map((r) => r.fit!)),
        borderline: mean(borderlineRows.map((r) => r.fit!)),
      },
      auc: { combined: aucFit, slotFormality: aucFitSf, colorOnly: aucFitCol },
      lowBand: { flagged: lowFlagged, flaggedTotal: flaggedRows.length, accepted: lowAccepted, acceptedTotal: acceptedRows.length },
      rows: oracleRows.map((r) => ({
        n: r.n,
        context: r.context,
        verdict: r.flagged ? "down" : r.borderline ? "borderline" : "accepted",
        fit: r.fit,
        fitSlotFormality: r.fitSf,
        fitColor: r.fitCol,
        pieces: r.pieces,
      })),
    },
  };
  writeFileSync(OUT_MD, md.join("\n"));
  writeFileSync(OUT_JSON, JSON.stringify(json, null, 2) + "\n");
  console.log(`wrote ${OUT_MD}`);
  console.log(`wrote ${OUT_JSON}`);
}

main();
