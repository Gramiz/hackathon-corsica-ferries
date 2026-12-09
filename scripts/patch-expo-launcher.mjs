// expo-dev-launcher 58.1.0 references an iOS 27.1 SDK API even with Xcode 27.0.
// Keep the default native toolbar in the development launcher. App UI is untouched.
// Version-specific and idempotent; remove after the upstream compatibility fix.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = new URL('../', import.meta.url);
const manifest = new URL('node_modules/expo-dev-launcher/package.json', root);
if (existsSync(manifest) && JSON.parse(readFileSync(manifest, 'utf8')).version === '58.1.0') {
  const file = new URL('node_modules/expo-dev-launcher/ios/SwiftUI/Navigation/DevLauncherToolbar.swift', root);
  const source = readFileSync(file, 'utf8');
  const start = source.indexOf('#if os(iOS) && compiler(>=6.4)');
  const end = source.indexOf('#endif', start);
  if (start >= 0 && end > start) {
    writeFileSync(file, source.slice(0, start) + '// Xcode 27.0 compatibility: use the default development toolbar.\n    self' + source.slice(end + '#endif'.length));
    console.log(`Applied Xcode 27.0 compatibility fallback: ${fileURLToPath(file)}`);
  }
}
