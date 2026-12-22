/**
 * T-167 — occasion intelligence: fine-grained taxonomy helpers, free-text
 * resolution, and smart suggestion ordering (time of day, weather, recent
 * picks, usage frequency). Pure functions so the picker stays testable.
 */
import { OCCASION_KEYS, type Occasion } from "@styleme/schema";
import { occasionLabel } from "@styleme/design";
import { OCCASION_BANDS } from "@styleme/engine";

/** Engine band center for an occasion (the same table the formality rule
 *  uses — one source of truth for "how dressed up is this plan"). */
function occasionBandCenter(occasion: Occasion): number {
  return OCCASION_BANDS[occasion].center;
}

export type OccasionGroupId = "work" | "social" | "out" | "move" | "home";

export interface OccasionGroup {
  id: OccasionGroupId;
  title: string;
  items: readonly Occasion[];
}

/** Browse collections — visual tiles, not a chip row or dropdown. */
export const OCCASION_GROUPS: readonly OccasionGroup[] = [
  {
    id: "work",
    title: "Work & formal",
    items: [
      "office",
      "work",
      "client-meeting",
      "interview",
      "presentation",
      "casual-friday",
      "funeral",
    ],
  },
  {
    id: "social",
    title: "Social",
    items: [
      "date",
      "date-night",
      "coffee",
      "brunch",
      "party",
      "night-out",
      "club",
      "wedding",
      "concert",
      "festival",
      "photoshoot",
    ],
  },
  {
    id: "out",
    title: "Out & about",
    items: ["errands", "day-out", "travel", "airport", "beach", "pool", "hiking", "run"],
  },
  {
    id: "move",
    title: "Move",
    items: ["gym", "yoga"],
  },
  {
    id: "home",
    title: "Low-key",
    items: ["casual", "stay-home", "sick-day", "rainy-day", "work-from-home"],
  },
];

const GROUP_BY_OCCASION: Record<Occasion, OccasionGroup> = (() => {
  const map = {} as Record<Occasion, OccasionGroup>;
  for (const group of OCCASION_GROUPS) {
    for (const item of group.items) map[item] = group;
  }
  return map;
})();

export function occasionName(occasion: Occasion): string {
  return occasionLabel[occasion] ?? occasion;
}

/**
 * T-206: total lookup — the `as Record` cast above masks a key that is in
 * the schema's OCCASION_KEYS but missing from the manual OCCASION_GROUPS
 * list (every sibling table is exhaustive by construction/compile:
 * OCCASION_PHRASE and SYNONYMS are Record literals, the engine's
 * OCCASION_BANDS is generated from OCCASION_KEYS + tested). An ungrouped
 * key used to make occasionGroup() return undefined and crash
 * suggestOccasions — which runs on every Today load — on `.title`.
 * The fallback reuses an existing group (no new user-facing string);
 * "out" is the least-wrong catch-all for an unknown plan.
 */
const UNGROUPED_FALLBACK: OccasionGroup = OCCASION_GROUPS.find((g) => g.id === "out")!;

export function occasionGroup(occasion: Occasion): OccasionGroup {
  return GROUP_BY_OCCASION[occasion] ?? UNGROUPED_FALLBACK;
}

/** Natural phrase for the "{occasion}" slot in tone templates. */
export const OCCASION_PHRASE: Record<Occasion, string> = {
  office: "the office",
  work: "work",
  "work-from-home": "working from home",
  interview: "an interview",
  presentation: "a presentation",
  "client-meeting": "a client meeting",
  "casual-friday": "casual Friday",
  funeral: "a funeral",
  date: "a date",
  coffee: "coffee",
  brunch: "brunch",
  "date-night": "date night",
  party: "a party",
  "night-out": "a night out",
  club: "the club",
  wedding: "a wedding",
  concert: "a concert",
  festival: "a festival",
  photoshoot: "a photoshoot",
  beach: "the beach",
  pool: "the pool",
  errands: "errands",
  travel: "travel",
  airport: "the airport",
  gym: "the gym",
  yoga: "yoga",
  run: "a run",
  hiking: "a hike",
  casual: "a casual day",
  "day-out": "a day out",
  "stay-home": "a night in",
  "sick-day": "a sick day",
  "rainy-day": "a rainy day",
};

/** Synonyms/keywords so free text ("wfh", "dinner date", "flight") resolves. */
const SYNONYMS: Record<Occasion, readonly string[]> = {
  office: ["office day", "workday", "9 to 5", "corporate"],
  work: ["working", "job", "desk", "weekday"],
  "work-from-home": ["wfh", "remote", "home office", "working from home", "zoom"],
  interview: ["job interview", "hiring", "recruiter"],
  presentation: ["pitch", "deck", "slides", "board meeting"],
  "client-meeting": ["client", "meeting", "sales call", "business meeting"],
  "casual-friday": ["dress down", "jeans friday", "friday office"],
  funeral: ["memorial", "wake", "service", "condolences"],
  date: ["dinner date", "drinks", "romantic", "first date"],
  coffee: ["coffee date", "cafe", "café", "latte"],
  brunch: ["weekend brunch", "mimosa", "lunch"],
  "date-night": ["dinner", "night date", "datenight", "evening date", "anniversary"],
  party: ["birthday", "celebration", "drinks party", "house party"],
  "night-out": ["night out", "drinks", "bars", "dancing", "nightlife"],
  club: ["clubbing", "nightclub", "rave"],
  wedding: ["reception", "ceremony", "bridal", "groom"],
  concert: ["gig", "live music", "show"],
  festival: ["music festival", "fair", "carnival", "outdoor festival"],
  photoshoot: ["shoot", "headshots", "camera", "editorial"],
  beach: ["beach day", "seaside", "sand", "ocean"],
  pool: ["poolside", "swim", "swimming", "lido"],
  errands: ["running errands", "groceries", "chores", "shopping", "appointments"],
  travel: ["vacation", "holiday", "road trip", "flying", "trip"],
  airport: ["flight", "flying", "terminal", "red eye"],
  gym: ["workout", "lifting", "exercise", "training"],
  yoga: ["pilates", "stretch", "meditation", "yoga class"],
  run: ["running", "jog", "jogging", "5k", "marathon"],
  hiking: ["hike", "trail", "outdoors", "trek"],
  casual: ["everyday", "relaxed", "nothing special", "hangout", "hang out"],
  "day-out": ["outing", "sightseeing", "museum", "stroll", "city day"],
  "stay-home": ["stay in", "staying in", "staying home", "home day", "lazy", "movie night"],
  "sick-day": ["sick", "unwell", "ill", "recovery", "doctor"],
  "rainy-day": ["rain", "rainy", "storm", "wet day", "monsoon"],
};

export interface OccasionClock {
  hour: number;
  /** 0 = Sunday … 6 = Saturday */
  weekday: number;
  tempC?: number;
  isRaining?: boolean;
}

export interface OccasionHistory {
  recent: Occasion[];
  freq: Partial<Record<Occasion, number>>;
}

export interface OccasionSuggestion {
  occasion: Occasion;
  label: string;
  group: string;
  reason: string;
  score: number;
}

function normalize(text: string): string {
  return text.toLowerCase().trim().replace(/\s+/g, " ");
}

function textScore(occasion: Occasion, query: string): number {
  if (!query) return 0;
  const label = normalize(occasionName(occasion));
  const key = occasion.toLowerCase();
  const keyWords = key.replace(/-/g, " ");
  const synonyms = SYNONYMS[occasion];
  let best = 0;
  const candidates = [label, key, keyWords, ...synonyms];
  for (const c of candidates) {
    const cand = normalize(c);
    if (!cand) continue;
    if (cand === query) best = Math.max(best, 14);
    else if (cand.startsWith(query)) best = Math.max(best, 10);
    else if (query.length >= 2 && cand.includes(query)) best = Math.max(best, 7);
  }
  // Multi-word query: every token must prefix a word in a candidate.
  const tokens = query.split(" ").filter(Boolean);
  if (tokens.length > 1) {
    for (const c of candidates) {
      const words = normalize(c).split(/[\s-]+/);
      if (tokens.every((t) => words.some((w) => w.startsWith(t)))) best = Math.max(best, 9);
    }
  }
  return best;
}

interface ContextRule {
  when: (clock: OccasionClock) => boolean;
  boosts: Partial<Record<Occasion, number>>;
  reason: string;
}

const isWeekend = (c: OccasionClock) => c.weekday === 0 || c.weekday === 6;
const isFriday = (c: OccasionClock) => c.weekday === 5;
const morning = (c: OccasionClock) => c.hour >= 5 && c.hour < 11;
const midday = (c: OccasionClock) => c.hour >= 11 && c.hour < 17;
const evening = (c: OccasionClock) => c.hour >= 17 && c.hour < 22;
const late = (c: OccasionClock) => c.hour >= 22 || c.hour < 5;

const CONTEXT_RULES: readonly ContextRule[] = [
  {
    when: (c) => c.isRaining === true,
    boosts: { "rainy-day": 3.2, "stay-home": 1.4, "work-from-home": 0.6 },
    reason: "It's raining",
  },
  {
    when: (c) => (c.tempC ?? 18) >= 28,
    boosts: { beach: 1.8, pool: 2.0 },
    reason: "Hot one today",
  },
  {
    when: (c) => (c.tempC ?? 18) <= 5,
    boosts: { "stay-home": 0.9, airport: 0.4 },
    reason: "Cold out",
  },
  {
    when: (c) => isWeekend(c) && morning(c),
    boosts: { brunch: 2.8, coffee: 1.8, errands: 1.6, gym: 1.1, run: 1.2, hiking: 1.1 },
    reason: "Weekend morning",
  },
  {
    when: (c) => isWeekend(c) && midday(c),
    boosts: {
      "day-out": 2.4,
      errands: 1.8,
      casual: 1.2,
      hiking: 1.2,
      beach: 1.4,
      pool: 1.4,
      photoshoot: 1.0,
      festival: 1.0,
    },
    reason: "Weekend afternoon",
  },
  {
    when: (c) => isWeekend(c) && evening(c),
    boosts: {
      "date-night": 2.4,
      party: 1.8,
      "night-out": 2.0,
      concert: 1.5,
      festival: 1.2,
      casual: 0.8,
    },
    reason: "Weekend evening",
  },
  {
    when: (c) => isWeekend(c) && late(c),
    boosts: { "stay-home": 1.5, "night-out": 1.6 },
    reason: "Late weekend night",
  },
  {
    when: (c) => isFriday(c) && c.hour >= 15 && !late(c),
    boosts: { "date-night": 2.6, "night-out": 2.0, "casual-friday": 1.2, party: 1.4 },
    reason: "Friday evening",
  },
  {
    when: (c) => !isWeekend(c) && morning(c),
    boosts: {
      work: 2.6,
      office: 2.2,
      "work-from-home": 1.7,
      coffee: 1.0,
      gym: 1.0,
      "casual-friday": 1.0,
    },
    reason: "Weekday morning",
  },
  {
    when: (c) => !isWeekend(c) && midday(c),
    boosts: {
      work: 2.4,
      office: 2.0,
      "work-from-home": 1.9,
      "client-meeting": 1.3,
      interview: 0.8,
      presentation: 0.8,
      "casual-friday": 1.4,
      errands: 0.7,
    },
    reason: "Weekday hours",
  },
  {
    when: (c) => !isWeekend(c) && evening(c),
    boosts: {
      gym: 1.8,
      yoga: 1.4,
      run: 1.4,
      errands: 1.4,
      "date-night": 1.6,
      "stay-home": 1.2,
      coffee: 0.8,
    },
    reason: "After work",
  },
  {
    when: (c) => !isWeekend(c) && late(c),
    boosts: { "stay-home": 1.6, "sick-day": 0.4 },
    reason: "Late night",
  },
];

function contextScores(clock: OccasionClock): {
  boost: Map<Occasion, number>;
  reason: Map<Occasion, string>;
} {
  const boost = new Map<Occasion, number>();
  const reason = new Map<Occasion, string>();
  const bestSingle = new Map<Occasion, number>();
  for (const rule of CONTEXT_RULES) {
    if (!rule.when(clock)) continue;
    for (const key of OCCASION_KEYS) {
      const b = rule.boosts[key];
      if (!b) continue;
      boost.set(key, (boost.get(key) ?? 0) + b);
      // Keep the reason of the strongest single context rule for this occasion.
      if (b > (bestSingle.get(key) ?? 0)) {
        bestSingle.set(key, b);
        reason.set(key, rule.reason);
      }
    }
  }
  return { boost, reason };
}

function historyScore(
  occasion: Occasion,
  history: OccasionHistory,
): { boost: number; reason: string | null } {
  let boost = 0;
  let reason: string | null = null;
  const recentIdx = history.recent.indexOf(occasion);
  if (recentIdx >= 0) {
    boost += Math.max(0.6, 2.4 - recentIdx * 0.6);
    reason = "You picked this recently";
  }
  const count = history.freq[occasion] ?? 0;
  if (count > 0) {
    boost += Math.min(2.0, Math.log2(1 + count) * 0.55);
    if (count >= 3) reason = "You pick this often";
  }
  return { boost, reason };
}

export interface SuggestOptions {
  query?: string;
  history?: OccasionHistory;
  /** T-180: wardrobe fit — when present, occasions the wardrobe can't dress
   *  get down-ranked (a nudge, never a hide: they stay in grouped browse). */
  wardrobe?: WardrobeFit;
  limit?: number;
}

/** T-180: what the picker needs to rank dressability — the available
 *  wardrobe's mean formality vs each occasion band center. */
export interface WardrobeFit {
  /** Mean attrs.formality across available pieces (null-safe: omit the
   *  wardrobe arg entirely when the user has nothing yet). */
  formalityCenter: number;
}

/** Down-rank weight: an occasion 2+ bands away from the wardrobe drops
 *  ~1 full point (tile order), but never leaves the grouped browse. */
const UNDRESSABLE_PENALTY = 0.8;
const UNDRESSABLE_GAP = 1.5;

/** T-180: formality-band distance penalty — how far this occasion sits from
 *  what the user's wardrobe can actually dress. 0 = dressable. */
export function dressabilityPenalty(occasion: Occasion, wardrobe: WardrobeFit): number {
  const gap = Math.abs(occasionBandCenter(occasion) - wardrobe.formalityCenter);
  return gap > UNDRESSABLE_GAP ? (gap - UNDRESSABLE_GAP) * UNDRESSABLE_PENALTY : 0;
}

/**
 * Rank occasions for the current moment. With a query, only text matches are
 * returned (sorted by match + context/history). Without one, returns the
 * smart "right now" ordering across the whole taxonomy.
 */
export function suggestOccasions(
  clock: OccasionClock,
  opts: SuggestOptions = {},
): OccasionSuggestion[] {
  const query = normalize(opts.query ?? "");
  const history = opts.history ?? { recent: [], freq: {} };
  const { boost, reason: contextReason } = contextScores(clock);
  const out: OccasionSuggestion[] = [];
  for (const occasion of OCCASION_KEYS) {
    const match = textScore(occasion, query);
    if (query && match === 0) continue;
    const hist = historyScore(occasion, history);
    const ctxBoost = boost.get(occasion) ?? 0;
    // T-180: wardrobe-blind no more — occasions the available wardrobe can't
    // dress sink in the tiles (still browsable; the engine's real feasibility
    // check happens at recommend time, this is presentation-layer honesty).
    const fit = opts.wardrobe ? dressabilityPenalty(occasion, opts.wardrobe) : 0;
    const score = match * 2 + ctxBoost + hist.boost - fit;
    const reason =
      query && match > 0
        ? `Matches “${query}”`
        : contextReason.get(occasion) ?? hist.reason ?? "Good for right now";
    out.push({
      occasion,
      label: occasionName(occasion),
      group: occasionGroup(occasion).title,
      reason,
      score,
    });
  }
  out.sort((a, b) => b.score - a.score || a.label.localeCompare(b.label));
  return opts.limit !== undefined ? out.slice(0, opts.limit) : out;
}

/** Resolve free text to the best occasion, or null when nothing matches. */
export function resolveOccasionText(
  text: string,
  clock: OccasionClock,
  history?: OccasionHistory,
): Occasion | null {
  const query = normalize(text);
  if (!query) return null;
  const matches = suggestOccasions(clock, { query, history, limit: 1 });
  return matches[0]?.occasion ?? null;
}

export function emptyHistory(): OccasionHistory {
  return { recent: [], freq: {} };
}

export function parseOccasionHistory(
  recentRaw: string | null,
  freqRaw: string | null,
): OccasionHistory {
  const valid = new Set<string>(OCCASION_KEYS);
  let recent: Occasion[] = [];
  if (recentRaw) {
    try {
      const parsed: unknown = JSON.parse(recentRaw);
      if (Array.isArray(parsed)) {
        recent = parsed.filter((x): x is Occasion => typeof x === "string" && valid.has(x)).slice(0, 8);
      }
    } catch {
      recent = [];
    }
  }
  const freq: Partial<Record<Occasion, number>> = {};
  if (freqRaw) {
    try {
      const parsed: unknown = JSON.parse(freqRaw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
          if (valid.has(k) && typeof v === "number" && Number.isFinite(v) && v > 0) {
            freq[k as Occasion] = Math.min(999, Math.round(v));
          }
        }
      }
    } catch {
      // ignore corrupt history
    }
  }
  return { recent, freq };
}

export function recordOccasionPick(history: OccasionHistory, chosen: Occasion): OccasionHistory {
  return {
    recent: [chosen, ...history.recent.filter((o) => o !== chosen)].slice(0, 8),
    freq: { ...history.freq, [chosen]: Math.min(999, (history.freq[chosen] ?? 0) + 1) },
  };
}

/** Initial occasion when no prior choice exists: the smartest current guess. */
export function defaultOccasion(clock: OccasionClock, history?: OccasionHistory): Occasion {
  return suggestOccasions(clock, { history, limit: 1 })[0]?.occasion ?? "casual";
}

/** Current local clock in the shape the suggestion engine expects. */
export function currentClock(weather?: { tempC: number; isRaining: boolean }): OccasionClock {
  const now = new Date();
  return {
    hour: now.getHours(),
    weekday: now.getDay(),
    tempC: weather?.tempC,
    isRaining: weather?.isRaining,
  };
}

/** Parse persisted last occasion safely. */
export function parseStoredOccasion(raw: string | null): Occasion | null {
  if (!raw) return null;
  return (OCCASION_KEYS as readonly string[]).includes(raw) ? (raw as Occasion) : null;
}
