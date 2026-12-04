const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// 1. Tambahkan 'wasm' ke dalam assetExts agar Metro bisa mem-bundle file .wasm
config.resolver.assetExts.push('wasm');

// 2. Tambahkan header COEP & COOP untuk dukungan SharedArrayBuffer pada expo-sqlite Web
config.server.enhanceMiddleware = (middleware) => {
  return (req, res, next) => {
    res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    middleware(req, res, next);
  };
};

module.exports = config;