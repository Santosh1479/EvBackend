const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// Don't force a CSS input here; nativewind will pick up styles via tailwind config.
module.exports = withNativeWind(config);