/**
 * StyleMe design tokens — first principles of design.
 *
 * Rules this system enforces:
 *  - ONE accent color. Neutrals do the rest.
 *  - Two type sizes per screen, max (display + body).
 *  - 8pt spacing grid; xs 4 is reserved for tight chrome (no other exceptions).
 *  - 16px primary radius, with small/large/pill steps (one corner language).
 *  - No gradients, no shadows on text, no decorative chrome.
 *  - Every screen: one primary action.
 */
import type { Occasion } from "@styleme/schema";

export const colors = {
  // neutrals (light)
  bg: "#FAF9F7",
  surface: "#FFFFFF",
  surfaceAlt: "#F1EFEA",
  ink: "#141414",
  inkSoft: "#5C5952",
  inkFaint: "#9B968C",
  line: "#E5E1D8",

  // neutrals (dark)
  bgDark: "#111110",
  surfaceDark: "#1C1C1A",
  surfaceAltDark: "#262624",
  inkDark: "#F2F0EB",
  inkSoftDark: "#A8A49B",
  inkFaintDark: "#6E6A61",
  lineDark: "#2E2E2B",

  // the single accent (user-pickable later; default: a calm rust)
  accent: "#B4552D",
  accentSoft: "#F3E2D7",

  // status
  ok: "#3E7C4F",
  warn: "#B07C1F",
  bad: "#A83A32",
} as const;

/**
 * Semantic themes — same token names over light/dark palettes.
 * Screens consume these via a scheme-aware hook (apps/mobile/src/lib/theme.ts);
 * the flat `colors` export stays for static, non-scheme surfaces (swatches etc.).
 */
export type ThemeColors = {
  bg: string;
  surface: string;
  surfaceAlt: string;
  ink: string;
  inkSoft: string;
  inkFaint: string;
  line: string;
  overlayStrong: string;
  overlaySoft: string;
  /** Translucent chrome tint for glass bars (dark uses ink-based tint). */
  chrome: string;
  chromeBorder: string;
  /** Whether this scheme is dark (used by the glass chrome / motion fallbacks). */
  isDark: boolean;
  accent: string;
  accentSoft: string;
  /** Text/icon color on accent-filled surfaces (toggles, radio dots). */
  onAccent: string;
  /** Text/icon color on danger (bad) fills — per-theme so buttons hit 4.5:1. */
  onBad: string;
  /** Primary action fill: rust in light, restrained ink in dark. */
  actionBg: string;
  /** Text/icon on the primary action fill. */
  onAction: string;
  ok: string;
  warn: string;
  bad: string;
};

export const themes: Record<"light" | "dark" | "nightowl" | "rust" | "catppuccin" | "gruvbox" | "tokyo-night" | "nord", ThemeColors> = {
  light: {
    bg: "#FAF9F7",
    surface: "#FFFFFF",
    surfaceAlt: "#F1EFEA",
    ink: "#141414",
    inkSoft: "#5C5952",
    inkFaint: "#9B968C",
    line: "#E5E1D8",
    overlayStrong: "rgba(250,249,247,0.97)",
    overlaySoft: "rgba(250,249,247,0.92)",
    chrome: "rgba(255,255,255,0.78)",
    chromeBorder: "rgba(229,225,216,0.76)",
    isDark: false,
    accent: "#B4552D",
    accentSoft: "#F3E2D7",
    onAccent: "#FFFFFF",
    onBad: "#FFFFFF",
    actionBg: "#B4552D",
    onAction: "#FFFFFF",
    ok: "#3E7C4F",
    warn: "#B07C1F",
    bad: "#A83A32",
  },
  dark: {
    // T-285 Nightowl — the default: deep warm dark, warm cream text, bold
    // amber-gold accent (not rust). Candlelit wardrobe, not corporate dark.
    bg: "#0F0D0A",
    surface: "#1A1714",
    surfaceAlt: "#26201A",
    ink: "#EDE6DA",
    inkSoft: "#B8AC9A",
    inkFaint: "#7E7364",
    line: "#332B22",
    overlayStrong: "rgba(15,13,10,0.97)",
    overlaySoft: "rgba(15,13,10,0.92)",
    chrome: "rgba(26,23,20,0.72)",
    chromeBorder: "rgba(51,43,34,0.72)",
    isDark: true,
    accent: "#E8B04B",
    accentSoft: "#3A2E18",
    onAccent: "#1A1408",
    onBad: "#1A1408",
    actionBg: "#E8B04B",
    onAction: "#1A1408",
    ok: "#6FBF7F",
    warn: "#E0A83C",
    bad: "#E06A5C",
  },
  rust: {
    // T-285: classic dark with the original rust accent — kept as an option.
    bg: "#111110",
    surface: "#1C1C1A",
    surfaceAlt: "#262624",
    ink: "#F2F0EB",
    inkSoft: "#A8A49B",
    inkFaint: "#6E6A61",
    line: "#2E2E2B",
    overlayStrong: "rgba(17,17,16,0.97)",
    overlaySoft: "rgba(17,17,16,0.92)",
    chrome: "rgba(28,28,26,0.72)",
    chromeBorder: "rgba(46,46,43,0.72)",
    isDark: true,
    accent: "#D2754A",
    accentSoft: "#382218",
    onAccent: "#FFFFFF",
    onBad: "#FFFFFF",
    actionBg: "#262624",
    onAction: "#F2F0EB",
    ok: "#3E7C4F",
    warn: "#B07C1F",
    bad: "#A83A32",
  },
  nightowl: {
    // T-291: explicit Nightowl named preset (same palette as default dark).
    bg: "#0F0D0A",
    surface: "#1A1714",
    surfaceAlt: "#26201A",
    ink: "#EDE6DA",
    inkSoft: "#B8AC9A",
    inkFaint: "#7E7364",
    line: "#332B22",
    overlayStrong: "rgba(15,13,10,0.97)",
    overlaySoft: "rgba(15,13,10,0.92)",
    chrome: "rgba(26,23,20,0.72)",
    chromeBorder: "rgba(51,43,34,0.72)",
    isDark: true,
    accent: "#E8B04B",
    accentSoft: "#3A2E18",
    onAccent: "#1A1408",
    onBad: "#1A1408",
    actionBg: "#E8B04B",
    onAction: "#1A1408",
    ok: "#6FBF7F",
    warn: "#E0A83C",
    bad: "#E06A5C",
  },
  catppuccin: {
    // T-291: Catppuccin Mocha — soft pastel dark, mauve accent.
    bg: "#1E1E2E",
    surface: "#313244",
    surfaceAlt: "#45475A",
    ink: "#CDD6F4",
    inkSoft: "#BAC2DE",
    inkFaint: "#9CA3BD",
    line: "#585B70",
    overlayStrong: "rgba(30,30,46,0.97)",
    overlaySoft: "rgba(30,30,46,0.92)",
    chrome: "rgba(49,50,68,0.72)",
    chromeBorder: "rgba(88,91,112,0.72)",
    isDark: true,
    accent: "#CBA6F7",
    accentSoft: "#3A2D52",
    onAccent: "#1E1E2E",
    onBad: "#1E1E2E",
    actionBg: "#CBA6F7",
    onAction: "#1E1E2E",
    ok: "#A6E3A1",
    warn: "#F9E2AF",
    bad: "#F38BA8",
  },
  gruvbox: {
    // T-291: Gruvbox — retro warm dark, gold accent.
    bg: "#282828",
    surface: "#3C3836",
    surfaceAlt: "#504945",
    ink: "#EBDBB2",
    inkSoft: "#D5C4A1",
    inkFaint: "#B3A591",
    line: "#665C54",
    overlayStrong: "rgba(40,40,40,0.97)",
    overlaySoft: "rgba(40,40,40,0.92)",
    chrome: "rgba(60,56,54,0.72)",
    chromeBorder: "rgba(102,92,84,0.72)",
    isDark: true,
    accent: "#FABD2F",
    accentSoft: "#4A3F1F",
    onAccent: "#282828",
    onBad: "#141414",
    actionBg: "#FABD2F",
    onAction: "#282828",
    ok: "#B8BB26",
    warn: "#FABD2F",
    bad: "#FB4934",
  },
  "tokyo-night": {
    // T-291: Tokyo Night — neon city dark, blue accent.
    bg: "#1A1B26",
    surface: "#24283B",
    surfaceAlt: "#2F3549",
    ink: "#C0CAF5",
    inkSoft: "#9AA5CE",
    inkFaint: "#8A93B8",
    line: "#3B4261",
    overlayStrong: "rgba(26,27,38,0.97)",
    overlaySoft: "rgba(26,27,38,0.92)",
    chrome: "rgba(36,40,59,0.72)",
    chromeBorder: "rgba(59,66,97,0.72)",
    isDark: true,
    accent: "#7AA2F7",
    accentSoft: "#26335A",
    onAccent: "#1A1B26",
    onBad: "#1A1B26",
    actionBg: "#7AA2F7",
    onAction: "#1A1B26",
    ok: "#9ECE6A",
    warn: "#E0AF68",
    bad: "#F7768E",
  },
  nord: {
    // T-291: Nord — cool arctic dark, frost-blue accent.
    bg: "#2E3440",
    surface: "#3B4252",
    surfaceAlt: "#434C5E",
    ink: "#D8DEE9",
    inkSoft: "#C8D0DC",
    inkFaint: "#AAB2C0",
    line: "#4C566A",
    overlayStrong: "rgba(46,52,64,0.97)",
    overlaySoft: "rgba(46,52,64,0.92)",
    chrome: "rgba(59,66,82,0.72)",
    chromeBorder: "rgba(76,86,106,0.72)",
    isDark: true,
    accent: "#88C0D0",
    accentSoft: "#2F434C",
    onAccent: "#2E3440",
    onBad: "#0F0F0F",
    actionBg: "#88C0D0",
    onAction: "#2E3440",
    ok: "#A3BE8C",
    warn: "#EBCB8B",
    bad: "#BF616A",
  },
};

/** T-285/T-291: Nightowl dark is the app default; named themes + light/rust stay selectable; null/undefined schemes fall back safely. */
export function getTheme(scheme: keyof typeof themes | null | undefined): ThemeColors {
  if (scheme && scheme in themes) return themes[scheme];
  return themes.light;
}

/**
 * T-216 "Surprise me" variants — same token system, different values.
 * Each is a complete, readable scheme: ink/inkSoft/inkFaint keep ≥4.5:1 on
 * their bg/surface pair, and onAccent/onAction stay white-on-accent except
 * high-contrast, whose primary action inverts to black-on-white.
 * Order is stable — the app picks one per day by index, never at random.
 */
export interface ThemeVariant {
  id: "warm-dark" | "cool-dark" | "sepia-light" | "high-contrast";
  /** Human label for the settings screen ("Today: Warm dark"). */
  name: string;
  theme: ThemeColors;
}

export const themeVariants: readonly ThemeVariant[] = [
  {
    id: "warm-dark",
    name: "Warm dark",
    theme: {
      bg: "#171310",
      surface: "#211B16",
      surfaceAlt: "#2C241D",
      ink: "#F3EAE0",
      inkSoft: "#B5A897",
      inkFaint: "#80735F",
      line: "#3A3128",
      overlayStrong: "rgba(23,19,16,0.97)",
      overlaySoft: "rgba(23,19,16,0.92)",
      chrome: "rgba(33,27,22,0.72)",
      chromeBorder: "rgba(58,49,40,0.72)",
      isDark: true,
      accent: "#D58650",
      accentSoft: "#3A2A1E",
      onAccent: "#FFFFFF",
      onBad: "#FFFFFF",
      actionBg: "#2C241D",
      onAction: "#F3EAE0",
      ok: "#3E7C4F",
      warn: "#B07C1F",
      bad: "#A83A32",
    },
  },
  {
    id: "cool-dark",
    name: "Cool dark",
    theme: {
      bg: "#10141A",
      surface: "#1A2029",
      surfaceAlt: "#242C38",
      ink: "#E9F0F7",
      inkSoft: "#97A6B8",
      inkFaint: "#617083",
      line: "#2C3644",
      overlayStrong: "rgba(16,20,26,0.97)",
      overlaySoft: "rgba(16,20,26,0.92)",
      chrome: "rgba(26,32,41,0.72)",
      chromeBorder: "rgba(44,54,68,0.72)",
      isDark: true,
      accent: "#6FB3AD",
      accentSoft: "#1E3033",
      onAccent: "#FFFFFF",
      onBad: "#FFFFFF",
      actionBg: "#242C38",
      onAction: "#E9F0F7",
      ok: "#3E7C4F",
      warn: "#B07C1F",
      bad: "#A83A32",
    },
  },
  {
    id: "sepia-light",
    name: "Sepia light",
    theme: {
      bg: "#F2ECDF",
      surface: "#FBF7EE",
      surfaceAlt: "#E9E0CC",
      ink: "#2A2318",
      inkSoft: "#6A5C44",
      inkFaint: "#9C8D6F",
      line: "#DCD2B8",
      overlayStrong: "rgba(242,236,223,0.97)",
      overlaySoft: "rgba(242,236,223,0.92)",
      chrome: "rgba(251,247,238,0.78)",
      chromeBorder: "rgba(220,210,184,0.76)",
      isDark: false,
      accent: "#A64B2A",
      accentSoft: "#EFD9CC",
      onAccent: "#FFFFFF",
      onBad: "#FFFFFF",
      actionBg: "#A64B2A",
      onAction: "#FFFFFF",
      ok: "#3E7C4F",
      warn: "#B07C1F",
      bad: "#A83A32",
    },
  },
  {
    id: "high-contrast",
    name: "High contrast",
    theme: {
      bg: "#000000",
      surface: "#0E0E0E",
      surfaceAlt: "#1C1C1C",
      ink: "#FFFFFF",
      inkSoft: "#D6D6D6",
      inkFaint: "#9A9A9A",
      line: "#3D3D3D",
      overlayStrong: "rgba(0,0,0,0.97)",
      overlaySoft: "rgba(0,0,0,0.92)",
      chrome: "rgba(14,14,14,0.72)",
      chromeBorder: "rgba(61,61,61,0.72)",
      isDark: true,
      accent: "#F0783F",
      accentSoft: "#33241C",
      onAccent: "#FFFFFF",
      onBad: "#000000",
      // Inverted action: the loudest surface in the scheme.
      actionBg: "#FFFFFF",
      onAction: "#000000",
      ok: "#58A86C",
      warn: "#D9A33C",
      bad: "#E05548",
    },
  },
] as const;

export const paletteSwatch: Record<string, string> = {
  black: "#181818",
  white: "#FAFAF8",
  cream: "#F0E6CD",
  grey: "#808082",
  navy: "#1C2644",
  tan: "#CDAF7D",
  brown: "#5F3E26",
  red: "#C82626",
  orange: "#EB821E",
  yellow: "#F0D23C",
  green: "#328246",
  teal: "#237882",
  blue: "#2D5FB4",
  purple: "#734696",
  pink: "#EB96B4",
  rust: "#AA502D",
};

export const space = {
  xs: 4,
  s: 8,
  m: 16,
  l: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radius = {
  sm: 10,
  md: 16,
  lg: 24,
  pill: 999,
} as const;

export const type = {
  display: {
    fontFamily: "DMSerifDisplay",
    fontSize: 30,
    fontWeight: "400" as const,
    lineHeight: 36,
  },
  title: { fontSize: 20, fontWeight: "600" as const, lineHeight: 26 },
  body: { fontSize: 16, fontWeight: "400" as const, lineHeight: 24 },
  caption: { fontSize: 13, fontWeight: "500" as const, lineHeight: 18 },
} as const;

/**
 * T-217: label table keyed over the schema's 33 occasions. The inferred
 * literal below is asserted against Record<Occasion, string> — a key that
 * exists in OCCASION_KEYS but is missing here is a COMPILE ERROR in this
 * package (before: the UI silently fell back to the raw key, e.g.
 * "client-meeting" instead of "Client meeting"). The export keeps the
 * string-indexed type: wear_log rows carry free-form occasion strings
 * (legacy data — db.ts WearRow.occasion is `string | null`), so consumers
 * keep their `?? key` fallback. The old hand-mirrored `occasions` list is
 * gone: OCCASION_KEYS in the schema is the single source of truth.
 */
const occasionLabels = {
  office: "Office",
  work: "Work",
  "work-from-home": "Work from home",
  interview: "Interview",
  presentation: "Presentation",
  "client-meeting": "Client meeting",
  "casual-friday": "Casual Friday",
  funeral: "Funeral",
  date: "Date",
  coffee: "Coffee",
  brunch: "Brunch",
  "date-night": "Date night",
  party: "Party",
  "night-out": "Night out",
  club: "Club",
  wedding: "Wedding",
  concert: "Concert",
  festival: "Festival",
  photoshoot: "Photoshoot",
  beach: "Beach",
  pool: "Pool",
  errands: "Errands",
  travel: "Travel",
  airport: "Airport",
  gym: "Gym",
  yoga: "Yoga",
  run: "Run",
  hiking: "Hiking",
  casual: "Casual",
  "day-out": "Day out",
  "stay-home": "Staying in",
  "sick-day": "Sick day",
  "rainy-day": "Rainy day",
};

// T-217 exhaustiveness gate — missing a schema occasion's label here is a
// build error. The const exists to be asserted, not used.
const occasionLabelsExhaustive: Record<Occasion, string> = occasionLabels;
void occasionLabelsExhaustive;

export const occasionLabel: Record<string, string> = occasionLabels;
