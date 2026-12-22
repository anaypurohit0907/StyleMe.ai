import Constants from "expo-constants";
import * as Sentry from "@sentry/react-native";

/**
 * T-216 — crash reports are an explicit, reversible user choice.
 *
 * Init semantics (Sentry can only be started sensibly once per process):
 *   ON  -> init, unless already active (a runtime flip ON works immediately)
 *   OFF -> Sentry.close() — the SDK's documented "stops sending events" —
 *          effective immediately, not at next launch.
 * Expo Go has no native Sentry module — it is never started there, matching
 * the pre-T-216 module-scope guard (the team runs Expo Go daily).
 *
 * Privacy stance is unchanged from the old module-scope init: no default
 * PII, and replay masks all text and images — "No cloud photos" means a
 * crash report must not leak wardrobe photos or screen text either.
 */

let active = false;
let starting = false;

const OPTIONS: Parameters<typeof Sentry.init>[0] = {
  dsn: "https://2c4e33b5d465e0751d603c4684b970bb@o4512051902939136.ingest.de.sentry.io/4512618120872016",
  sendDefaultPii: false,
  tracesSampleRate: __DEV__ ? 1.0 : 0.1,
  integrations: [
    Sentry.mobileReplayIntegration({
      maskAllText: true,
      maskAllImages: true,
    }),
  ],
  replaysSessionSampleRate: 0.0,
  replaysOnErrorSampleRate: 1.0,
};

/** Apply the user's crash-reporting choice. Never throws. */
export async function setCrashReporting(on: boolean): Promise<void> {
  if (on) {
    if (active || starting) return;
    if (Constants.appOwnership === "expo") return;
    starting = true;
    try {
      // A re-init after close() is the runtime flip-OFF→ON path; the native
      // side keeps its singleton, the JS client re-binds fresh.
      Sentry.init(OPTIONS);
      active = true;
    } catch {
      // Crash reporting is best-effort — a failure must not surface.
    } finally {
      starting = false;
    }
  } else {
    if (!active) return;
    active = false;
    try {
      await Sentry.close();
    } catch {
      // Best-effort stop; next launch re-reads the preference.
    }
  }
}

/** True when the SDK was started this session (Settings can show real state). */
export function isCrashReportingActive(): boolean {
  return active;
}
