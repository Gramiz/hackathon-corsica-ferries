import React, { Component, Suspense, lazy, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { cabins, formatDuration, pointAlong, shipDecks } from '@corsica/shared';
import { useNativeMap } from '../../lib/native-map-context';
import { useTrip } from '../../lib/trip-context';
import { useColors } from '../../theme';
import { Icon } from '../../components/Icon';
import { Action, Body } from '../../components/ui';
import { RoundButton } from '../reservation/components';
import { initialBoatView, maxZoom, minZoom, type BoatView } from '../reservation/boat/boat-view';
import type { GuideOverlayData } from '../reservation/boat/GuideOverlay';
import { NativeDeckPlan } from './NativeDeckPlan';

const Scene = lazy(() => import('../reservation/BoatScene').then(module => ({ default: module.BoatScene })));
const compatible = cabins.map(cabin => cabin.id);
const empty: string[] = [];
class SceneBoundary extends Component<{ children: React.ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export default function GuidanceScreen() {
  const map = useNativeMap(); const c = useColors(); const inset = useSafeAreaInsets();
  const dark = useColorScheme() === 'dark'; const trip = useTrip();
  const [view, setView] = useState<BoatView>({ ...initialBoatView, yaw: -.75, tilt: .95 });
  const [panelHeight, setPanelHeight] = useState(280);
  const [headerHeight, setHeaderHeight] = useState(130);
  const level = shipDecks.find(deck => deck.id === map.deck)!.level;
  const guide = useMemo<GuideOverlayData>(() => ({
    route: map.route?.steps.filter(step => step.level === level).flatMap(step => step.points) ?? [],
    here: map.current ? (map.current.level === level ? { ...pointAlong(map.current, map.tracker.metres), radius: 2 } : null)
      : map.from?.level === level ? { x: map.from.x, y: map.from.y, radius: 2 } : null,
    target: map.end?.level === level ? { x: map.end.x, y: map.end.y } : null,
  }), [map.route, map.current, map.tracker.metres, map.from, map.end, level]);
  const options = (mode: string, id?: string) => router.push({ pathname: '/map-options', params: { mode, ...(id ? { id } : {}) } });
  const selected = useMemo(() => map.target?.kind === 'cabin' ? [map.target.id] : [], [map.target]);
  const ready = map.sceneStatus === 'ready';
  const arrived = map.tracker.status === 'arrived';
  const bottom = Math.max(inset.bottom, 12) + 60;
  return <View style={[styles.page, { backgroundColor: c.background }]}>
    {map.sceneStatus !== 'failed' && <View style={[StyleSheet.absoluteFill, { opacity: map.display === '3d' ? 1 : 0 }]} pointerEvents={map.display === '3d' ? 'auto' : 'none'} accessibilityElementsHidden={map.display !== '3d'}>
      <SceneBoundary onError={map.failScene}><Suspense fallback={<View style={styles.center}><ActivityIndicator color={c.primary} accessibilityLabel="Préparation du navire" /></View>}>
        <Scene deckId={map.deck} cabins={cabins} occupied={empty} selected={selected} compatible={compatible} view={view} onView={setView}
          onSelect={id => map.chooseTarget({ kind: 'cabin', id })} onSelectPoi={id => options('place', id)} onSelectDeck={map.setDeck}
          dark={dark} night exploded={false} selectedPoi={map.target?.kind === 'poi' ? map.target.id : null} guide={guide}
          padding={{ top: inset.top + headerHeight + 20, bottom: panelHeight + bottom + 12, fitBottom: panelHeight + bottom + 12 }} reduceMotion={map.reduceMotion} onReady={map.readyScene} />
      </Suspense></SceneBoundary>
    </View>}
    {map.display === '2d' && <NativeDeckPlan deck={map.deck} guide={guide} top={inset.top + headerHeight + 20} bottom={panelHeight + bottom + 12} onPoi={id => options('place', id)} />}
    <View onLayout={event => setHeaderHeight(event.nativeEvent.layout.height)} style={[styles.header, { top: inset.top + 8 }]} pointerEvents="box-none">
      <View style={[styles.heading, { backgroundColor: c.surface }]}>
        <View style={{ flex: 1 }}><Text accessibilityRole="header" style={[styles.title, { color: c.ink }]}>Carte du navire</Text><Text style={{ color: c.secondary, fontSize: 15 }}>{trip.view?.sailing.vesselName ?? 'Mega Serena'} · plan de démonstration</Text></View>
        <RoundButton icon="layers" label={`Choisir un pont. Pont actuel : ${map.deck}`} onPress={() => options('decks')} />
      </View>
      <View style={[styles.segment, { backgroundColor: c.surface }]} accessibilityRole="tablist">
        {(['3d', '2d'] as const).map(mode => <Pressable key={mode} accessibilityRole="tab" accessibilityState={{ selected: map.display === mode, disabled: mode === '3d' && map.sceneStatus === 'failed' }} disabled={mode === '3d' && map.sceneStatus === 'failed'} onPress={() => map.setDisplay(mode)} style={[styles.segmentItem, map.display === mode && { backgroundColor: c.muted }]}><Text style={{ color: c.ink, fontSize: 15, fontWeight: '600' }}>{mode === '3d' ? 'Vue 3D' : 'Plan 2D'}</Text></Pressable>)}
      </View>
    </View>
    {map.display === '3d' && ready && <View style={[styles.tools, { top: inset.top + headerHeight + 24 }]}>
      <RoundButton icon="reset" label="Recentrer le bateau" onPress={() => setView({ ...initialBoatView, yaw: -.75, tilt: .95 })} />
      <RoundButton icon="plus" label="Zoomer" disabled={view.zoom >= maxZoom} onPress={() => setView(v => ({ ...v, zoom: Math.min(maxZoom, v.zoom * 1.3) }))} />
      <RoundButton icon="minus" label="Dézoomer" disabled={view.zoom <= minZoom} onPress={() => setView(v => ({ ...v, zoom: Math.max(minZoom, v.zoom / 1.3) }))} />
    </View>}
    <View onLayout={event => setPanelHeight(event.nativeEvent.layout.height)} style={[styles.panel, { bottom, backgroundColor: c.surface }]}>
      <ScrollView contentContainerStyle={{ gap: 8 }} keyboardShouldPersistTaps="handled">
      <View style={styles.panelTitle}><Text style={{ color: c.ink, fontSize: 20, fontWeight: '700', flex: 1 }}>Pont {map.deck}</Text><RoundButton icon="qr" label="Scanner un QR code pour me situer" onPress={() => options('scan')} /></View>
      <Pressable accessibilityRole="button" accessibilityHint="Choisir votre position ou scanner un repère" onPress={() => options('origin')} style={styles.row}><Icon name="pin" color={c.primary} /><View style={{ flex: 1 }}><Text style={{ color: c.secondary, fontSize: 13 }}>Position déclarée</Text><Text style={{ color: c.ink, fontSize: 17 }}>{map.from?.label ?? 'Où êtes-vous ?'}</Text></View><Icon name="chevron" color={c.secondary} size={16} /></Pressable>
      <Pressable accessibilityRole="button" onPress={() => options('destination')} style={styles.row}><Icon name="compass" color={c.primary} /><Text style={{ color: c.ink, fontSize: 17, fontWeight: '600', flex: 1 }}>{map.end?.label ?? 'Où voulez-vous aller ?'}</Text><Icon name="chevron" color={c.secondary} size={16} /></Pressable>
      {map.computing && <View style={styles.row}><ActivityIndicator color={c.primary} /><Body>Calcul de votre trajet…</Body></View>}
      {map.samePlace && <Body muted>Vous avez choisi le même départ et la même arrivée.</Body>}
      {!!map.routeError && <Body style={{ color: c.danger }}>{map.routeError}</Body>}
      {map.from && map.target && !map.route && !map.computing && !map.samePlace && !map.routeError && <Body muted>{map.stepFree ? 'Aucun trajet sans escalier. Consultez les options ou demandez de l’aide à l’accueil.' : 'Aucun trajet trouvé depuis ce départ.'}</Body>}
      {map.route ? <Action title={arrived ? 'Arrivé à destination · voir le trajet' : `${map.route.metres} m · ${formatDuration(map.route.seconds)} · Voir les étapes`} onPress={() => options('route')} />
        : <Action title="Me situer" secondary onPress={() => options('origin')} />}
      {map.sceneStatus === 'failed' && <Text style={{ color: c.secondary, fontSize: 13 }}>La 3D est indisponible. Le plan et le guidage restent accessibles.</Text>}
      </ScrollView>
    </View>
  </View>;
}
const styles = StyleSheet.create({
  page: { flex: 1 }, center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { position: 'absolute', left: 16, right: 16, gap: 8, zIndex: 10 }, heading: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 8, borderRadius: 16 },
  title: { fontSize: 24, fontWeight: '700' }, segment: { flexDirection: 'row', alignSelf: 'flex-start', borderRadius: 12, padding: 3 },
  segmentItem: { minHeight: 48, minWidth: 92, alignItems: 'center', justifyContent: 'center', borderRadius: 9, paddingHorizontal: 12 },
  tools: { position: 'absolute', right: 16, gap: 8, zIndex: 5 }, panel: { position: 'absolute', left: 16, right: 16, borderRadius: 16, padding: 16, gap: 8, maxHeight: '55%', zIndex: 10 },
  panelTitle: { flexDirection: 'row', alignItems: 'center', gap: 8 }, row: { minHeight: 48, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 12 },
});
