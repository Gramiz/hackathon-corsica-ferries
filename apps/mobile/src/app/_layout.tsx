import '../theme/PlatformStyles';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { Platform,useColorScheme } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { TripProvider } from '../lib/trip-context';
import { ReservationProvider } from '../lib/reservation-context';
import { BoatProvider } from '../lib/boat-context';
import { IntroSplash } from '../features/intro/IntroSplash';
import { NativeMapProvider } from '../lib/native-map-context';
import { setToolsButtonVisible } from 'expo-dev-client';
// Le bouton « outils » flottant d'Expo recouvre « Fermer » et « Recentrer » en haut à droite.
// Le menu développeur reste accessible en secouant le téléphone (⌘D sur simulateur).
if (__DEV__ && Platform.OS !== 'web') { try { setToolsButtonVisible(false); } catch { /* app sans dev client */ } }
export default function RootLayout() {
  const scheme = useColorScheme();
  const dark = Platform.OS!=='web' && scheme === 'dark';
  return <ThemeProvider value={dark ? DarkTheme : DefaultTheme}><TripProvider><ReservationProvider><BoatProvider><NativeMapProvider><StatusBar style="auto" /><Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal',...(Platform.OS==='web' ? { headerShown: false } : {}) }}><Stack.Screen name="(tabs)" options={{ headerShown: false }} /><Stack.Screen name="cabins" options={{ headerShown: false, animation: 'fade', gestureEnabled: true }} /><Stack.Screen name="guidance" options={{ headerShown: false }} /><Stack.Screen name="embed" options={{ headerShown: false }} /><Stack.Screen name="enregistre" options={{ headerShown: false, animation: 'fade' }} /><Stack.Screen name="parking" options={{ title: 'Ma voiture' }} /><Stack.Screen name="map-options" options={({ route }) => ({ presentation: 'formSheet', sheetAllowedDetents: (route.params as { mode?: string } | undefined)?.mode === 'navigation' ? [.46, 1] : [.65, 1], sheetGrabberVisible: true, headerShown: true, title: 'À bord' })} /></Stack><IntroSplash /></NativeMapProvider></BoatProvider></ReservationProvider></TripProvider></ThemeProvider>;
}
