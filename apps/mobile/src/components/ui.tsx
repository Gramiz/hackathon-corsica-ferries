import React from 'react';
import { ActivityIndicator, Platform,Pressable, RefreshControl, ScrollView, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { router } from 'expo-router';
import { Icon } from './Icon';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useColors } from '../theme';

export function Page({ children, withHeader = false, wide = false, onRefresh }: { children: React.ReactNode; withHeader?: boolean; wide?: boolean; onRefresh?: () => Promise<unknown> }) {
  const c = useColors();
  // Tirer la page vers le bas pour l'actualiser.
  const [refreshing, setRefreshing] = React.useState(false);
  const pull = () => { setRefreshing(true); void onRefresh?.().finally(() => setRefreshing(false)); };
  return <SafeAreaView style={{ flex: 1, backgroundColor: c.background }} edges={withHeader ? ['left', 'right'] : ['top', 'left', 'right']}><ScrollView contentInsetAdjustmentBehavior={withHeader ? 'automatic' : 'never'} contentContainerStyle={[s.page,Platform.OS==='web' && { maxWidth: wide ? 1240 : 840,paddingTop: 32,paddingBottom: 48 }]} keyboardShouldPersistTaps="handled" refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={pull} tintColor={c.primary} /> : undefined}>{Platform.OS==='web' && withHeader && <View style={{ flexDirection: 'row',justifyContent: 'space-between',alignItems: 'center',gap: 16 }}><Pressable accessibilityRole="button" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} style={{ minHeight: 44,flexDirection: 'row',gap: 8,alignItems: 'center' }}><Icon name="back" size={18} color={c.primary} /><Body>Retour</Body></Pressable><Pressable accessibilityRole="link" onPress={() => router.navigate('/')} style={{ minHeight: 44,justifyContent: 'center' }}><Text style={{ color: c.ink,fontSize: 17,fontWeight: '700' }}>Corsica Ferries</Text></Pressable></View>}{children}</ScrollView></SafeAreaView>;
}
export function Title({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  const c = useColors();
  return <View style={s.heading}><View style={{ flex: 1 }}><Text accessibilityRole="header" style={[s.title, { color: c.ink }]}>{title}</Text>{subtitle && <Text style={[s.body, { color: c.secondary, marginTop: 6 }]}>{subtitle}</Text>}</View>{action}</View>;
}
export function Body({ children, muted = false, style }: { children: React.ReactNode; muted?: boolean; style?: object }) {
  const c = useColors(); return <Text style={[s.body, { color: muted ? c.secondary : c.ink }, style]}>{children}</Text>;
}
export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const c = useColors(); return <View style={{ gap: 12, marginTop: 12 }}><Text accessibilityRole="header" style={[s.sectionTitle, { color: c.ink }]}>{title}</Text>{children}</View>;
}
export function Surface({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  const c = useColors(); return <View style={[s.surface, { backgroundColor: c.surface }, style]}>{children}</View>;
}
export function Action({ title, onPress, secondary = false, disabled = false, busy = false }: { title: string; onPress: () => void; secondary?: boolean; disabled?: boolean; busy?: boolean }) {
  const c = useColors(); return <Pressable accessibilityRole="button" accessibilityState={{ disabled: disabled || busy, busy }} disabled={disabled || busy} onPress={onPress} style={({ pressed }) => [s.action, { backgroundColor: disabled ? c.muted : secondary ? c.surface : c.accent, opacity: pressed ? 0.7 : 1, borderWidth: secondary ? 1 : 0, borderColor: c.line }]}>{busy && <ActivityIndicator color={c.onAccent} />}<Text style={[s.actionText, { color: disabled ? c.secondary : secondary ? c.ink : c.onAccent }]}>{title}</Text></Pressable>;
}
export function Connection({ connected, error, retry }: { connected: boolean; error: string | null; retry: () => void }) {
  const c = useColors();
  return <View style={{ gap: 8 }}><Text accessibilityLiveRegion="polite" style={{ color: c.secondary, fontSize: 13 }}>{connected && !error ? 'Synchronisé avec l’équipage' : 'Connexion en cours · informations à actualiser'}</Text>{error && <View style={{ gap: 8 }}><Body style={{ color: c.danger }}>{error}</Body><Action title="Réessayer la connexion" onPress={retry} secondary /></View>}</View>;
}
export const s = StyleSheet.create({
  page: { padding: 20, paddingBottom: 120, gap: 20, maxWidth: 700, width: '100%', alignSelf: 'center' },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 12 }, title: { fontSize: 32, fontWeight: '700', letterSpacing: -0.5 }, body: { fontSize: Platform.OS === 'web' ? 16 : 17, lineHeight: Platform.OS === 'web' ? 23 : 24 },
  sectionTitle: { fontSize: 21, fontWeight: '600' }, surface: { padding: 18, borderRadius: 16, gap: 12 },
  action: { minHeight: 52, borderRadius: 12, paddingVertical: 14, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 10 },
  actionText: { fontSize: 16, fontWeight: '600', textAlign: 'center' },
});
