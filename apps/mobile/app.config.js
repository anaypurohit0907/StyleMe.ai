/**
 * T-384 — Play Store build variant.
 *
 * The default build is the GitHub `apk-latest` sideload APK and keeps the
 * in-app APK update checker (REQUEST_INSTALL_PACKAGES + update.ts).
 * Play policy forbids self-updating outside Play, so a Play build sets
 * EXPO_PUBLIC_PLAY_BUILD=1 at prebuild/bundle time: the install-packages
 * permission is stripped here and update.ts disables its checker/downloader.
 */
const appJson = require("./app.json");

module.exports = () => {
  const config = JSON.parse(JSON.stringify(appJson.expo));
  if (process.env.EXPO_PUBLIC_PLAY_BUILD === "1") {
    const perms = (config.android?.permissions ?? []).filter(
      (p) => p !== "android.permission.REQUEST_INSTALL_PACKAGES",
    );
    if (config.android) config.android.permissions = perms;
  }
  return config;
};
