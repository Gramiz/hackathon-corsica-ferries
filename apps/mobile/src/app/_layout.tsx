import '../theme/PlatformStyles';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { Platform,useColorScheme } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { AccountProvider } from '../lib/account-context';
import { ReservationProvider } from '../lib/reservation-context';
import { BoatProvider } from '../lib/boat-context';
export default function RootLayout() {
  const scheme = useColorScheme();
  const dark = Platform.OS==='web' || scheme === 'dark';
  return <ThemeProvider value={dark ? DarkTheme : DefaultTheme}><AccountProvider><ReservationProvider><BoatProvider><StatusBar style="auto" /><Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal',...(Platform.OS==='web' ? { headerShown: false } : {}) }}><Stack.Screen name="(tabs)" options={{ headerShown: false }} /><Stack.Screen name="sailings" options={{ title: "Traversées" }} /><Stack.Screen name="cabins" options={{ headerShown: false, animation: "fade", gestureEnabled: true }} /><Stack.Screen name="checkout" options={{ title: "Votre réservation" }} /><Stack.Screen name="confirmation" options={{ title: "Validation", headerBackVisible: false, gestureEnabled: false }} /><Stack.Screen name="guidance" options={{ title: 'Rejoindre ma cabine' }} /><Stack.Screen name="integration-demo" options={{ title: "Réservation existante" }} /><Stack.Screen name="crew" options={{ title: 'Équipage' }} /></Stack></BoatProvider></ReservationProvider></AccountProvider></ThemeProvider>;
}
