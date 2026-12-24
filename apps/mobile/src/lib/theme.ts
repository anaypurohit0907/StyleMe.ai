import { useSyncExternalStore } from "react";
import { useColorScheme } from "react-native";
import { getTheme, themeVariants, type ThemeColors } from "@styleme/design";
import { metaGet, metaSet } from "@/lib/db";

/**
 * T-216 — app-owned theme preference.
 *
 * The app no longer depends on the phone's theme setting alone: the user
 * picks system / light / dark / surprise in Settings. "system" keeps today's
 * behavior (follow the OS, live); the others override it in-app.
 *
 * Store shape: a module cache + useSyncExternalStore, like the other meta
 * bridges. The root layout loads the preference BEFORE the splash hides, so
 * the first visible frame already wears the saved theme (no flash). Settings
 * updates the cache synchronously on tap — the live preview is the re-render.
 */
export type ThemePreference =
  | "system"
  | "light"
  | "dark"
  | "surprise"
  | "nightowl"
  | "catppuccin"
  | "gruvbox"
  | "tokyo-night"
  | "nord"
  | "rust";

const THEME_KEY = "themePreference";

// T-285: Nightowl dark is the fresh-install default (Anay order); "system" stays an option.
let pref: ThemePreference = "dark";
/** Stable for the whole session; the day's variant (surprise mode). */
let surpriseIndex = 0;
let loadStarted = false;
let listeners: Set<() => void> = new Set();

function emit(): void {
  for (const l of listeners) l();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Local calendar day as a stable seed string (no timezone drift mid-day). */
function todayKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

/** FNV-1a — tiny, deterministic, no dependency. */
function hashStr(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function pickSurpriseIndex(): number {
  return hashStr(todayKey(new Date())) % themeVariants.length;
}

/**
 * One-shot startup load (root layout, before the splash hides).
 * Never throws — a meta failure degrades to Nightowl dark, which is the default.
 */
export async function loadThemePreference(): Promise<void> {
  if (loadStarted) return;
  loadStarted = true;
  surpriseIndex = pickSurpriseIndex();
  try {
    const raw = await metaGet(THEME_KEY);
    const valid: ThemePreference[] = [
      "system", "light", "dark", "surprise", "nightowl", "catppuccin", "gruvbox", "tokyo-night", "nord", "rust",
    ];
    if (raw && (valid as string[]).includes(raw)) {
      pref = raw as ThemePreference;
      emit();
    }
  } catch {
    // Nightowl dark stands.
  }
}

/** Settings tap: apply immediately (live preview) and persist. */
export async function setThemePreference(p: ThemePreference): Promise<void> {
  pref = p;
  emit();
  try {
    await metaSet(THEME_KEY, p);
  } catch {
    // In-memory choice still applies this session; next launch re-defaults.
  }
}

/** The surprise variant on show (settings screen names it: "Today: …"). */
export function currentSurpriseVariant(): (typeof themeVariants)[number] {
  return themeVariants[surpriseIndex % themeVariants.length]!;
}

/** The saved preference as state (Settings picker rows). */
export function useThemePreference(): ThemePreference {
  return useSyncExternalStore(subscribe, () => pref, () => pref);
}

export function useTheme(): ThemeColors {
  const osScheme = useColorScheme();
  const p = useSyncExternalStore(subscribe, () => pref, () => pref);
  if (p === "system") return getTheme(osScheme);
  if (p === "surprise") return currentSurpriseVariant().theme;
  return getTheme(p);
}
