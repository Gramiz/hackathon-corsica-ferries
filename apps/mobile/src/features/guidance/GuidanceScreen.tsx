import React, { Component, Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, AppState, Image, Pressable, StyleSheet, Text, View, useColorScheme, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { cabins, pointAlong, shipDecks } from '@corsica/shared';
import { useNativeMap } from '../../lib/native-map-context';
import { useTrip } from '../../lib/trip-context';
import { useColors } from '../../theme';
import { Icon } from '../../components/Icon';
import { DeckPicker } from '../../components/DeckPicker';
import { RoundButton } from '../reservation/components';
import { initialBoatView, maxZoom, minZoom, type BoatView } from '../reservation/boat/boat-view';
import type { GuideOverlayData } from '../reservation/boat/GuideOverlay';
import { NativeDeckPlan } from './NativeDeckPlan';
import { openMapOptions } from './NavigationPanel';
import { VoyageProgram } from './VoyageProgram';
import { SeaBackground } from './SeaBackground';
import { WeatherButton } from '../weather/NativeWeather';

const Scene = lazy(() => import('../reservation/BoatScene').then(module => ({ default: module.BoatScene })));
const Voyage = lazy(() => import('../voyage/NativeVoyage'));
const compatible = cabins.map(cabin => cabin.id);
const empty: string[] = [];
const initialView = { ...initialBoatView, yaw: -1.32, tilt: .95 };
class SceneBoundary extends Component<{ children: React.ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export default function GuidanceScreen() {
  const map = useNativeMap(); const c = useColors(); const inset = useSafeAreaInsets();
  const dark = useColorScheme() === 'dark';
  const { height } = useWindowDimensions();
  const [decksOpen, setDecksOpen] = useState(false);
  const [programOpen, setProgramOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');
  useEffect(() => { const subscription = AppState.addEventListener('change', state => setAppActive(state === 'active')); return () => subscription.remove(); }, []);
  useFocusEffect(useCallback(() => { setFocused(true); return () => { setFocused(false); setDecksOpen(false); setProgramOpen(false); }; }, []));
  const [view, setView] = useState<BoatView>(initialView);
  const level = shipDecks.find(deck => deck.id === map.deck)!.level;
  const guide = useMemo<GuideOverlayData>(() => ({
    route: map.route?.steps.filter(step => step.level === level).flatMap(step => step.points) ?? [],
    here: map.current ? (map.current.level === level ? { ...pointAlong(map.current, map.tracker.metres), radius: 2 } : null)
      : map.from?.level === level ? { x: map.from.x, y: map.from.y, radius: 2 } : null,
    target: map.end?.level === level ? { x: map.end.x, y: map.end.y } : null,
  }), [map.route, map.current, map.tracker.metres, map.from, map.end, level]);
  const { view: trip } = useTrip();
  // Traversée : le navire rapetisse, la carte marine apparaît puis la caméra recule ; et l'inverse au retour.
  const [voyage, setVoyage] = useState<'off' | 'zooming' | 'loading' | 'open' | 'closing'>('off');
  const [voyageIssue, setVoyageIssue] = useState(false);
  const voyageOpacity = useRef(new Animated.Value(0)).current;
  const shipView = useRef<BoatView>(initialView);
  const fadeMs = map.reduceMotion ? 0 : 320;
  const openVoyage = () => {
    setDecksOpen(false); setProgramOpen(false); setVoyageIssue(false);
    shipView.current = view; voyageOpacity.setValue(0);
    if (map.display === '3d' && !map.reduceMotion) { setView(v => ({ ...v, zoom: minZoom, panX: 0, panZ: 0 })); setVoyage('zooming'); }
    else setVoyage('loading');
  };
  // La scène de la traversée se prépare une fois le navire affiché (rien de plus au lancement),
  // puis reste montée, invisible : l'ouvrir ne recharge rien, et son contexte 3D n'est jamais détruit.
  const [preload, setPreload] = useState(false);
  const [prepared, setPrepared] = useState(false);
  useEffect(() => {
    if (map.sceneStatus === 'loading' || preload) return;
    const timer = setTimeout(() => setPreload(true), 1500);
    return () => clearTimeout(timer);
  }, [map.sceneStatus, preload]);
  const markPrepared = useCallback(() => setPrepared(true), []);
  const showVoyage = useCallback(() => {
    Animated.timing(voyageOpacity, { toValue: 1, duration: fadeMs, useNativeDriver: true }).start(() => setVoyage(state => state === 'loading' ? 'open' : state));
  }, [voyageOpacity, fadeMs]);
  const leaveVoyage = useCallback(() => {
    setVoyage('off'); voyageOpacity.setValue(0); setView(shipView.current);
  }, [voyageOpacity]);
  const hideVoyage = useCallback(() => {
    Animated.timing(voyageOpacity, { toValue: 0, duration: fadeMs, useNativeDriver: true }).start(leaveVoyage);
  }, [voyageOpacity, fadeMs, leaveVoyage]);
  // Un trajet demandé ailleurs (« M’y rendre ») doit être visible : on quitte la traversée.
  useEffect(() => { if (map.target) leaveVoyage(); }, [map.target]);
  useEffect(() => { if (voyage === 'loading' && prepared) showVoyage(); }, [voyage, prepared, showVoyage]);
  useEffect(() => {
    if (voyage !== 'zooming') return;
    const timer = setTimeout(() => setVoyage('loading'), 450);
    return () => clearTimeout(timer);
  }, [voyage]);
  const sailing = trip?.sailing;
  const inVoyage = voyage === 'loading' || voyage === 'open' || voyage === 'closing';
  const myCabins = useMemo(() => trip?.cabins.map(cabin => cabin.id) ?? [], [trip?.cabins]);
  const selected = useMemo(() => map.target?.kind === 'cabin' ? [map.target.id] : [], [map.target]);
  const bottom = Math.max(inset.bottom, 12) + 60;
  const frameBottom = bottom + 76;
  const padding = { top: inset.top + (trip ? 124 : 64), bottom: frameBottom, fitBottom: frameBottom };
  useFocusEffect(useCallback(() => {
    if (map.navigation === 'hidden') return;
    map.setNavigation('hidden');
    openMapOptions('navigation');
  }, [map.navigation, map.setNavigation]));
  return <View style={styles.page}>
    {focused && <StatusBar style="light" />}
    <SeaBackground />
    {map.sceneStatus !== 'failed' && <View style={[StyleSheet.absoluteFill, { opacity: map.display === '3d' ? 1 : 0 }]} pointerEvents={map.display === '3d' ? 'auto' : 'none'} accessibilityElementsHidden={map.display !== '3d'}>
      <SceneBoundary onError={map.failScene}><Suspense fallback={<View style={styles.center}><ActivityIndicator color="#FFFFFF" accessibilityLabel="Préparation du navire" /></View>}>
        <Scene deckId={map.deck} cabins={cabins} occupied={empty} selected={selected} compatible={compatible} view={view} onView={setView}
          onSelect={id => map.chooseTarget({ kind: 'cabin', id })} onSelectPoi={id => openMapOptions('place', id)} onSelectDeck={map.setDeck}
          dark={dark} night exploded={false} selectedPoi={map.target?.kind === 'poi' ? map.target.id : null} guide={guide}
          padding={padding} reduceMotion={map.reduceMotion} animateGuide={focused && appActive && map.display === '3d'} onReady={map.readyScene} />
      </Suspense></SceneBoundary>
    </View>}
    {map.display === '2d' && <NativeDeckPlan deck={map.deck} guide={guide} top={padding.top} bottom={padding.bottom} onPoi={id => openMapOptions('place', id)} onCabin={id => map.chooseTarget({ kind: 'cabin', id })} myCabins={myCabins} targetCabin={map.target?.kind === 'cabin' ? map.target.id : null} />}
    {(preload || inVoyage) && sailing && <Animated.View style={[StyleSheet.absoluteFill, { opacity: voyageOpacity }]} pointerEvents={inVoyage ? 'auto' : 'none'} accessibilityElementsHidden={!inVoyage} importantForAccessibility={inVoyage ? 'auto' : 'no-hide-descendants'}>
      <SceneBoundary onError={() => { leaveVoyage(); setVoyageIssue(true); }}><Suspense fallback={null}>
        <Voyage sailing={sailing} open={voyage === 'open'} top={inset.top} bottom={bottom} onBack={() => setVoyage('closing')} reduceMotion={map.reduceMotion} onReady={markPrepared} onClosed={hideVoyage} />
      </Suspense></SceneBoundary>
    </Animated.View>}
    <View pointerEvents="box-none" style={[styles.top, { top: inset.top + 8 }]}>
      {!inVoyage && <Pressable accessibilityRole="button" accessibilityLabel={map.display === '3d' ? 'Afficher le plan 2D' : 'Afficher la vue 3D'} accessibilityState={{ disabled: map.sceneStatus === 'failed' }} disabled={map.sceneStatus === 'failed'} onPress={() => map.setDisplay(map.display === '3d' ? '2d' : '3d')} style={({ pressed }) => [styles.mode, { backgroundColor: c.surface, opacity: pressed ? .65 : 1 }]}>
        <Text style={{ color: c.ink, fontSize: 17, fontWeight: '600' }}>{map.sceneStatus === 'failed' ? 'Plan 2D · 3D indisponible' : map.display === '3d' ? 'Plan 2D' : 'Vue 3D'}</Text>
      </Pressable>}
      {voyage !== 'open' && voyage !== 'closing' && <View style={[styles.brand, { backgroundColor: c.accent }]}><Image source={require('../../../public/images/logo-corsica-ferries-detoure.png')} accessibilityLabel="Corsica Ferries" resizeMode="contain" style={{ width: '100%', height: 34 }} /></View>}
      {!inVoyage && map.display === '3d' && map.sceneStatus === 'ready' && <RoundButton icon="reset" label="Recentrer le bateau" onPress={() => setView(initialView)} />}
    </View>
    {!inVoyage && map.display === '3d' && map.sceneStatus === 'ready' && <View style={[styles.zoom, { top: inset.top + 72 }]}>
      <RoundButton icon="plus" label="Zoomer" disabled={view.zoom >= maxZoom} onPress={() => setView(v => ({ ...v, zoom: Math.min(maxZoom, v.zoom * 1.3) }))} />
      <RoundButton icon="minus" label="Dézoomer" disabled={view.zoom <= minZoom} onPress={() => setView(v => ({ ...v, zoom: Math.max(minZoom, v.zoom / 1.3) }))} />
    </View>}
    {(decksOpen || programOpen) && <Pressable accessibilityRole="button" accessibilityLabel="Fermer la liste" onPress={() => { setDecksOpen(false); setProgramOpen(false); }} style={[StyleSheet.absoluteFill, styles.veil]} />}
    {!inVoyage && trip && <View pointerEvents="box-none" style={[styles.program, { top: inset.top + 64 }]}>
      <VoyageProgram view={trip} open={programOpen} onOpenChange={open => { setProgramOpen(open); setDecksOpen(false); }} maxListHeight={height - inset.top - bottom - 150} />
      {!programOpen && !decksOpen && <WeatherButton sailing={trip.sailing} onPress={() => openMapOptions('weather')} />}
    </View>}
    {voyage !== 'open' && voyage !== 'closing' && <View pointerEvents="box-none" style={[styles.bottom, { bottom }]}>
      {inVoyage ? <View /> : <DeckPicker deck={map.deck} open={decksOpen} onOpenChange={open => { setDecksOpen(open); setProgramOpen(false); }} onChange={map.setDeck} maxListHeight={height - inset.top - bottom - 190} />}
      <View pointerEvents="box-none" style={styles.row}>
      {sailing && <Pressable accessibilityRole="button" accessibilityLabel="Voir la traversée sur la carte" accessibilityState={{ busy: voyage === 'zooming' || voyage === 'loading' }}
        disabled={voyage !== 'off'} onPress={openVoyage}
        style={({ pressed }) => [styles.gps, { backgroundColor: c.surface, opacity: pressed ? .65 : 1 }]}>
        {voyage === 'zooming' || voyage === 'loading' ? <ActivityIndicator color={c.primary} /> : <Icon name="ferry" color={c.primary} size={28} />}
      </Pressable>}
      <View pointerEvents="box-none" style={styles.actions}>
      {map.route && <Pressable accessibilityRole="button" accessibilityLabel="Scanner un QR code pour recaler ma position" onPress={() => router.push({ pathname: '/map-options', params: { mode: 'scan', returnTo: 'map' } })} style={({ pressed }) => [styles.gps, { backgroundColor: c.surface, opacity: pressed ? .65 : 1 }]}>
        <Icon name="qr" color={c.primary} size={28} />
      </Pressable>}
      <Pressable accessibilityRole="button" accessibilityLabel="Ouvrir la navigation" accessibilityHint="Scanner un repère ou choisir votre position et une destination" onPress={() => { if (voyage !== 'off') leaveVoyage(); openMapOptions('navigation'); }} disabled={voyage === 'loading'} style={({ pressed }) => [styles.gps, { backgroundColor: c.accent, opacity: pressed ? .65 : 1 }]}>
        <Icon name="compass" color={c.onAccent} size={28} />
      </Pressable>
      </View>
      </View>
    </View>}
    {voyageIssue && <Text accessibilityRole="alert" style={[styles.issue, { bottom: bottom + 140, backgroundColor: c.surface, color: c.danger }]}>La traversée ne peut pas s’afficher sur cet appareil.</Text>}
  </View>;
}
const styles = StyleSheet.create({
  page: { flex: 1 }, center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  top: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, zIndex: 5 },
  brand: { flex: 1, maxWidth: 170, minWidth: 64, minHeight: 48, paddingHorizontal: 8, justifyContent: 'center', borderRadius: 12 },
  mode: { minHeight: 48, borderRadius: 24, paddingHorizontal: 18, paddingVertical: 12, justifyContent: 'center', flexShrink: 1 },
  zoom: { position: 'absolute', right: 16, gap: 8, zIndex: 5 },
  veil: { zIndex: 9 },
  // À gauche des boutons de zoom ; déplié, il passe au-dessus de tout.
  program: { position: 'absolute', left: 16, right: 76, zIndex: 11, gap: 10, alignItems: 'flex-start' },
  bottom: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, zIndex: 10 },
  actions: { alignItems: 'center', gap: 12 },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  issue: { position: 'absolute', left: 16, right: 16, padding: 12, borderRadius: 12, textAlign: 'center' },
  gps: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
});
