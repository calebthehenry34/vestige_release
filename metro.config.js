// Most basic Metro config possible
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Only keep the essential config
module.exports = config;
