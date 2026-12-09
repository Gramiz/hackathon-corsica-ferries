import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { useColorScheme } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { AccountProvider } from '../lib/account-context';
import { ReservationProvider } from '../lib/reservation-context';
import { BoatProvider } from '../lib/boat-context';
export default function RootLayout() {
  const dark = useColorScheme() === 'dark';
  return <ThemeProvider value={dark ? DarkTheme : DefaultTheme}><AccountProvider><ReservationProvider><BoatProvider><StatusBar style="auto" /><Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}><Stack.Screen name="(tabs)" options={{ headerShown: false }} /><Stack.Screen name="sailings" options={{ title: "Traversées" }} /><Stack.Screen name="cabins" options={{ headerShown: false, animation: "fade", gestureEnabled: true }} /><Stack.Screen name="checkout" options={{ title: "Votre réservation" }} /><Stack.Screen name="guidance" options={{ title: 'Rejoindre ma cabine' }} /><Stack.Screen name="crew" options={{ title: 'Équipage' }} /></Stack></BoatProvider></ReservationProvider></AccountProvider></ThemeProvider>;
}
