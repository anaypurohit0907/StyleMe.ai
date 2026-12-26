/**
 * T-284 — in-app update checker for the side-loaded Android APK.
 *
 * The APK is distributed via the mutable GitHub release `apk-latest`, not
 * Play Store. On app open (after onboarding, fire-and-forget) we ask the
 * public GitHub API for the release + its machine-readable `build-info.json`
 * asset (`run_id` of the verified Android workflow run that produced the
 * published APK). The running app carries its own `EXPO_PUBLIC_BUILD_RUN_ID`
 * stamped by android.yml. GitHub Actions run ids are monotonic, so
 * `latestRunId > ownRunId` means a newer build is published.
 *
 * No silent auto-update: the user sees a banner on Today and taps Update
 * before anything downloads. Later dismisses for this app session; the next
 * open checks again. Offline/error/pre-stamp builds stay silent. Dev/Expo Go
 * builds carry no run id and never check.
 */
import { useSyncExternalStore } from "react";
import { Platform } from "react-native";
import Constants from "expo-constants";
import { File } from "expo-file-system";
import * as FileSystem from "expo-file-system/legacy";
import { logError, errorText } from "./pipeline-log";

const REPO = "anaypurohit0907/StyleMe.ai";
const RELEASE_URL = `https://api.github.com/repos/${REPO}/releases/tags/apk-latest`;
const APK_ASSET = "app-release.apk";
const BUILD_INFO_ASSET = "build-info.json";
const FALLBACK_APK_URL = `https://github.com/${REPO}/releases/download/apk-latest/${APK_ASSET}`;
const CHECK_TIMEOUT_MS = 8000;
const PROGRESS_THROTTLE_MS = 200;

export interface UpdateInfo {
  runId: number;
  /** Short "what's new" line parsed from the release body (or honest fallback). */
  summary: string;
  apkUrl: string;
  apkBytes: number | null;
  apkSha256: string | null;
  /** Diagnostics preview — banner is a test, not a real pending release. */
  preview: boolean;
}

export type UpdateState =
  | { kind: "idle" }
  | { kind: "none" }
  | { kind: "available"; info: UpdateInfo }
  | { kind: "downloading"; info: UpdateInfo; progress: number }
  | { kind: "installing"; info: UpdateInfo }
  | { kind: "error"; info: UpdateInfo; message: string; settings: boolean };

interface GhAsset {
  name?: string;
  browser_download_url?: string;
  size?: number;
}

interface GhRelease {
  body?: string | null;
  assets?: GhAsset[];
}

interface BuildInfo {
  run_id?: string | number;
  head_sha?: string;
  apk_sha256?: string;
  apk_bytes?: number;
  published_at?: string;
}

let state: UpdateState = { kind: "idle" };
let checkStarted = false;
let downloadTask: FileSystem.DownloadResumable | null = null;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function setState(next: UpdateState): void {
  state = next;
  emit();
}

/** Read the live state through a call so TS doesn't keep a stale narrowing. */
function currentState(): UpdateState {
  return state;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useUpdateState(): UpdateState {
  return useSyncExternalStore(subscribe, () => state, () => state);
}

/** The verified android.yml run id baked into this APK (null in dev/Expo Go). */
/**
 * T-384: Play Store builds (EXPO_PUBLIC_PLAY_BUILD=1) must not self-update
 * outside Play — no GitHub release check, no APK download, no installer
 * intent. The sideload/GitHub build keeps the T-284 checker unchanged.
 */
export function isPlayBuild(): boolean {
  return process.env.EXPO_PUBLIC_PLAY_BUILD === "1";
}

export function currentBuildRunId(): number | null {
  const raw = process.env.EXPO_PUBLIC_BUILD_RUN_ID;
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.trunc(n) : null;
}

function packageName(): string {
  return Constants.expoConfig?.android?.package ?? "com.o_anay.styleme";
}

async function fetchJson<T>(url: string): Promise<T> {
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = setTimeout(() => controller?.abort(), CHECK_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      headers: { Accept: "application/vnd.github+json" },
      signal: controller?.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

/** First bullets under "**What's new**" in the release body, else honest fallback. */
function summarizeNotes(body: string | null | undefined): string {
  const fallback = "Fixes and improvements from the latest build.";
  if (!body) return fallback;
  const lines = body
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const start = lines.findIndex((line) => /^\*\*what'?s new/i.test(line));
  if (start < 0) return fallback;
  const bullets: string[] = [];
  for (let i = start + 1; i < lines.length; i++) {
    const line = lines[i]!;
    if (/^\*\*/.test(line)) break;
    const bullet = line.match(/^[-*•]\s+(.*)$/);
    if (bullet?.[1]) bullets.push(bullet[1]);
    if (bullets.length >= 2) break;
  }
  if (bullets.length === 0) return fallback;
  const joined = bullets.join(" · ");
  return joined.length > 140 ? `${joined.slice(0, 137).trimEnd()}…` : joined;
}

function releaseAssets(release: GhRelease): GhAsset[] {
  return Array.isArray(release.assets) ? release.assets : [];
}

async function checkForUpdate(): Promise<UpdateInfo | null> {
  if (Platform.OS !== "android" || isPlayBuild()) return null;
  const ownRun = currentBuildRunId();
  if (ownRun === null) return null;
  const release = await fetchJson<GhRelease>(RELEASE_URL);
  const assets = releaseAssets(release);
  const infoAsset = assets.find((a) => a.name === BUILD_INFO_ASSET);
  if (!infoAsset?.browser_download_url) return null;
  const info = await fetchJson<BuildInfo>(infoAsset.browser_download_url);
  const latestRun = Number(info.run_id);
  if (!Number.isFinite(latestRun) || latestRun <= ownRun) return null;
  const apk = assets.find((a) => a.name === APK_ASSET);
  if (!apk?.browser_download_url) return null;
  return {
    runId: Math.trunc(latestRun),
    summary: summarizeNotes(release.body),
    apkUrl: apk.browser_download_url,
    apkBytes: typeof apk.size === "number" ? apk.size : null,
    apkSha256: typeof info.apk_sha256 === "string" ? info.apk_sha256 : null,
    preview: false,
  };
}

/**
 * One non-blocking check per app session (root Gate, after onboarding).
 * Any failure (offline, timeout, old release without build-info) stays silent.
 */
export function initUpdateCheck(): void {
  if (checkStarted || isPlayBuild()) return;
  checkStarted = true;
  void (async () => {
    try {
      const info = await checkForUpdate();
      if (currentState().kind !== "idle") return;
      setState(info ? { kind: "available", info } : { kind: "none" });
    } catch {
      if (currentState().kind === "idle") setState({ kind: "none" });
    }
  })();
}

async function cancelDownload(): Promise<void> {
  const task = downloadTask;
  downloadTask = null;
  if (!task) return;
  try {
    await task.cancelAsync();
  } catch {
    // already finished / never started
  }
}

/** "Later": hide the banner for this session; next app open checks again. */
export async function dismissUpdate(): Promise<void> {
  await cancelDownload();
  setState({ kind: "none" });
}

/** Hidden rider seam: show the banner immediately without touching server state. */
export async function previewUpdate(): Promise<void> {
  if (isPlayBuild()) return;
  await cancelDownload();
  const base: UpdateInfo = {
    runId: (currentBuildRunId() ?? 0) + 1,
    summary: "Fixes and improvements from the latest build.",
    apkUrl: FALLBACK_APK_URL,
    apkBytes: null,
    apkSha256: null,
    preview: true,
  };
  setState({ kind: "available", info: base });
  try {
    const release = await fetchJson<GhRelease>(RELEASE_URL);
    const assets = releaseAssets(release);
    const apk = assets.find((a) => a.name === APK_ASSET);
    const cur = currentState();
    if (apk?.browser_download_url && cur.kind === "available" && cur.info.preview) {
      setState({
        kind: "available",
        info: {
          ...base,
          apkUrl: apk.browser_download_url,
          apkBytes: typeof apk.size === "number" ? apk.size : null,
          summary: summarizeNotes(release.body),
        },
      });
    }
  } catch {
    // offline preview still shows the banner shape (Update will surface error)
  }
}

async function openInstaller(fileUri: string): Promise<void> {
  const contentUri = await FileSystem.getContentUriAsync(fileUri);
  const IntentLauncher = require("expo-intent-launcher") as typeof import("expo-intent-launcher");
  await IntentLauncher.startActivityAsync("android.intent.action.VIEW", {
    data: contentUri,
    type: "application/vnd.android.package-archive",
    // FLAG_GRANT_READ_URI_PERMISSION — lets the system installer read our FileProvider URI.
    flags: 1,
  });
}

/** Fallback link when the installer cannot open (e.g. unknown-sources blocked). */
export async function openInstallSettings(): Promise<void> {
  const pkg = packageName();
  const IntentLauncher = require("expo-intent-launcher") as typeof import("expo-intent-launcher");
  try {
    await IntentLauncher.startActivityAsync("android.settings.MANAGE_UNKNOWN_APP_SOURCES", {
      data: `package:${pkg}`,
    });
  } catch {
    try {
      await IntentLauncher.startActivityAsync("android.settings.APPLICATION_DETAILS_SETTINGS", {
        data: `package:${pkg}`,
      });
    } catch {
      // no settings entry available — error copy still explains what to do
    }
  }
}

/**
 * User tapped Update: download the published APK into app cache (progress
 * reported to the banner), then hand it to Android's package installer. The
 * installer asks for confirmation; nothing installs silently.
 */
export async function downloadAndInstall(info: UpdateInfo): Promise<void> {
  if (Platform.OS !== "android" || isPlayBuild()) return;
  const startKind = currentState().kind;
  if (startKind === "downloading" || startKind === "installing") return;
  setState({ kind: "downloading", info, progress: 0 });
  let checkFailed = false;
  try {
    const dir = FileSystem.cacheDirectory;
    if (!dir) throw new Error("no cache directory");
    const target = `${dir}styleme-update-${info.runId}.apk`;
    await FileSystem.deleteAsync(target, { idempotent: true }).catch(() => {});
    let lastEmit = 0;
    const task = FileSystem.createDownloadResumable(info.apkUrl, target, {}, (p) => {
      if (currentState().kind !== "downloading") return;
      const total = p.totalBytesExpectedToWrite;
      const frac = total > 0 ? Math.min(1, p.totalBytesWritten / total) : 0;
      const now = Date.now();
      if (now - lastEmit < PROGRESS_THROTTLE_MS && frac < 1) return;
      lastEmit = now;
      setState({ kind: "downloading", info, progress: frac });
    });
    downloadTask = task;
    const result = await task.downloadAsync();
    downloadTask = null;
    if (!result || result.status < 200 || result.status >= 300) {
      throw new Error(`download HTTP ${result?.status ?? "?"}`);
    }
    // T-296: verify the downloaded APK against the published build-info digest
    // before handing it to the installer. previewUpdate sets apkSha256 null → skip.
    if (info.apkSha256) {
      let digest: string;
      try {
        digest = (await new File(result.uri).digest("SHA-256")).toLowerCase();
      } catch (err) {
        checkFailed = true;
        throw err;
      }
      if (digest !== info.apkSha256.toLowerCase()) {
        checkFailed = true;
        throw new Error(`apk sha256 mismatch: got ${digest}, expected ${info.apkSha256}`);
      }
    }
    setState({ kind: "installing", info });
    await openInstaller(result.uri);
    // startActivityAsync resolves when the user returns to StyleMe. If the
    // install succeeded the app relaunched; if they backed out, keep the
    // banner available so they can try again.
    if (currentState().kind === "installing") setState({ kind: "available", info });
  } catch (err) {
    downloadTask = null;
    logError("update", `update failed: ${errorText(err)}`);
    const failedKind = currentState().kind;
    if (failedKind === "downloading" || failedKind === "installing") {
      setState(
        checkFailed
          ? {
              kind: "error",
              info,
              message: "Download check failed — try again.",
              settings: false,
            }
          : failedKind === "installing"
            ? {
                kind: "error",
                info,
                message: "Couldn't open the installer. Allow installs from StyleMe in Settings, then try again.",
                settings: true,
              }
            : {
                kind: "error",
                info,
                message: "Update failed — check your connection and try again.",
                settings: false,
              },
      );
    }
  }
}
