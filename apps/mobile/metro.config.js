const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Fiber's native distribution uses require('three'). Three r187's CJS entry
// calls Node-only process.emitWarning at import time. Resolve every native
// consumer (Fiber, the scene and addons) to one shared ESM build instead.
const threeModule = path.join(path.dirname(require.resolve('three')), 'three.module.js');

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'three' && (platform === 'ios' || platform === 'android' || platform === 'web')) {
    return { type: 'sourceFile', filePath: threeModule };
  }

  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
