import type { ExpoConfig } from 'expo/config';
const config: ExpoConfig = {
  name: 'Corsica Ferries', slug: 'corsica-cabines', version: '0.1.0',
  scheme: 'corsicacabines', orientation: 'portrait', userInterfaceStyle: 'automatic',
  ios: { bundleIdentifier: 'com.hackathon.corsicaferie', supportsTablet: false },
  android: { package: 'com.corsicacabines.hackathon', predictiveBackGestureEnabled: true },
  plugins: ['expo-router'], experiments: { typedRoutes: true },
};
export default config;
