import type { ExpoConfig } from 'expo/config';
const config: ExpoConfig = {
  name: 'Corsica Ferries', slug: 'corsica-cabines', version: '0.1.0',
  scheme: 'corsicacabines', orientation: 'portrait', userInterfaceStyle: 'automatic',
  ios: { bundleIdentifier: 'com.hackathon.corsicaferie', supportsTablet: false,
    // Textes fournis par iOS (bouton Cartes, caméra…) en français.
    infoPlist: { CFBundleDevelopmentRegion: 'fr', CFBundleLocalizations: ['fr'] } },
  android: { package: 'com.corsicacabines.hackathon', predictiveBackGestureEnabled: true },
  web: { bundler: 'metro',output: 'single',name: 'Corsica Ferries — Navire interactif' },
  plugins: ['expo-router', ['expo-camera', { cameraPermission: 'Autoriser Corsica Ferries à lire le QR code d’un repère pour vous situer à bord, ou celui de votre place de garage.', recordAudioAndroid: false, barcodeScannerEnabled: true }]], experiments: { typedRoutes: true },
};
export default config;
