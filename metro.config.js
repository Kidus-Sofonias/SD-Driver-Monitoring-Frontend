const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// Serve .glb (and other 3D/asset) model files through the bundler so the
// three.js vehicle scene can load them by URL on web.
config.resolver.assetExts.push("glb", "gltf", "bin");

module.exports = config;
