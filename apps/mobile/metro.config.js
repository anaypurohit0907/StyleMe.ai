const { getSentryExpoConfig } = require("@sentry/react-native/metro");

// Sentry serializer assigns Debug IDs to bundles/source maps.
const config = getSentryExpoConfig(__dirname);
// MobileCLIP ships as an ONNX asset; Metro doesn't know the extension by default.
config.resolver.assetExts.push("onnx");

module.exports = config;
