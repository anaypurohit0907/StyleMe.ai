import { useEffect } from "react";
import { Platform, useColorScheme } from "react-native";
import Constants from "expo-constants";
import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import * as SystemUI from "expo-system-ui";
import { NavigationBar } from "expo-navigation-bar";
import * as SplashScreen from "expo-splash-screen";
import * as Sentry from "@sentry/react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { getDb, metaGet } from "@/lib/db";
import { setVisionTagger } from "@/lib/vision";
import { initPipelineLog, log, logError, logFileHint, logWarn, errorText } from "@/lib/pipeline-log";
import { useTheme } from "@/lib/theme";
import { BlurTargetProvider } from "@/lib/blur-target";

SplashScreen.preventAutoHideAsync().catch(() => {});

// Sentry: errors + crashes always send (no sampling on errors).
// Privacy stance: no default PII — the app promises "No account. No cloud photos."
// and crash reports should carry no more than the stack.
// Expo Go has no native Sentry module — skip init there (team runs Expo Go daily).
if (Constants.appOwnership !== "expo") {
  Sentry.init({
    dsn: "https://2c4e33b5d465e0751d603c4684b970bb@o4512051902939136.ingest.de.sentry.io/4512618120872016",
    sendDefaultPii: false,
    tracesSampleRate: __DEV__ ? 1.0 : 0.1,
    integrations: [
      // Replay only sessions that hit an error — lean for beta, enough to debug.
      // Mask everything: "No cloud photos" means screenshots of the app must not
      // leak wardrobe photos or text either.
      Sentry.mobileReplayIntegration({
        maskAllText: true,
        maskAllImages: true,
      }),
    ],
    replaysSessionSampleRate: 0.0,
    replaysOnErrorSampleRate: 1.0,
  });
}

function Gate() {
  const router = useRouter();
  useEffect(() => {
    (async () => {
      let onboarded = false;
      try {
        // Resolve the sink before announcing its path: an un-awaited init can
        // make logFileHint() claim the external file before target() confirms it.
        await initPipelineLog();
        log(
          "app",
          `started v${Constants.expoConfig?.version ?? "?"} on ${Platform.OS}; log=${logFileHint()}`,
        );
        await getDb();
        // Native dev builds can opt into ONNX; Expo Go can use the local server.
        if (process.env.EXPO_PUBLIC_VISION === "onnx") {
          try {
            const { createOnnxTagger } = require("@/lib/onnx-tagger") as typeof import("@/lib/onnx-tagger");
            setVisionTagger(createOnnxTagger());
          } catch {
            // native module unavailable — mock tagger stays active
          }
        } else if (process.env.EXPO_PUBLIC_VISION === "remote") {
          try {
            const { remoteTagger } = require("@/lib/remote-tagger") as typeof import("@/lib/remote-tagger");
            setVisionTagger(remoteTagger);
          } catch {
            // local tagger unavailable — mock tagger stays active
          }
        }
        onboarded = (await metaGet("onboarded")) !== null;
        // T-175: one-time background backfill — items captured before
        // embedding persistence (T-169) and the raw-0..1 fix (T-161) keep
        // NULL embeddings and stale pattern/fit; the pair strip, style
        // register and coherence stay silent on them until re-read. Runs
        // offline, resumable, per-item idempotent — every launch cheaply
        // no-ops when nothing is stale. Fire-and-forget: never blocks the
        // splash or the first frame.
        if (onboarded) {
          const { retagStaleGarments } = require("@/lib/retag") as typeof import("@/lib/retag");
          void retagStaleGarments().catch((err: unknown) => {
            logWarn("app", `retag backfill failed: ${errorText(err)}`);
          });
        }
        // T-204: delete media files no garment row references — skipped /
        // retaken captures, pre-T-204 deletions, restore-replace leftovers.
        // Fire-and-forget like the backfill: never blocks the splash
        // (T-074 contract). Safe at startup: a live capture draft is
        // in-memory state, so the sweep can't race a mid-capture file.
        // require() — like the retag backfill above: media-gc pulls
        // expo-file-system, which the router-server web manifest pass
        // cannot load ("not supported on web"); a static import from the
        // root layout breaks the SSG bundle.
        if (onboarded) {
          const { sweepOrphanedMedia } = require("@/lib/media-gc") as typeof import("@/lib/media-gc");
          void sweepOrphanedMedia().catch((err: unknown) => {
            logWarn("app", `media gc failed: ${errorText(err)}`);
          });
        }
      } catch (err) {
        // T-074: a storage/db failure here must never trap the splash screen.
        logError("app", `startup FAILED: ${errorText(err)}`);
      } finally {
        await SplashScreen.hideAsync().catch(() => {});
        if (!onboarded) router.replace("/onboarding");
      }
    })();
  }, [router]);
  return null;
}

function RootLayout() {
  const t = useTheme();
  const scheme = useColorScheme();
  const [fontsLoaded, fontError] = useFonts({
    DMSerifDisplay: require("../../assets/fonts/DMSerifDisplay-Regular.ttf"),
  });
  // The root window sits behind the Android navigation bar / safe-area gaps.
  // Keep it in sync with the scheme so a dark app never flashes a white strip.
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(t.bg);
  }, [t.bg]);
  // Keep the splash up until the display face is ready; a font failure must
  // not trap the app (fall back to the system face).
  if (!fontsLoaded && !fontError) return null;
  // T-209: react-native-gesture-handler needs a root view or GestureDetector
  // (the freehand cutout mask editor) receives no touches on Android/iOS.
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      {Platform.OS === "android" && <NavigationBar style="auto" />}
      <BlurTargetProvider>
        <Gate />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.bg } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
          <Stack.Screen name="item/[id]" options={{ presentation: "card" }} />
        </Stack>
      </BlurTargetProvider>
    </GestureHandlerRootView>
  );
}

export default Sentry.wrap(RootLayout);
