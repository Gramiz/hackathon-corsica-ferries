import React, { Component, Suspense, lazy, useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, BackHandler, Pressable, StyleSheet, Text, View, useColorScheme, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { cabins, pointAlong, shipDecks } from '@corsica/shared';
import { useNativeMap } from '../../lib/native-map-context';
import { useColors } from '../../theme';
import { Icon } from '../../components/Icon';
import { DeckButton } from '../../components/DeckButton';
import { RoundButton } from '../reservation/components';
import { initialBoatView, maxZoom, minZoom, type BoatView } from '../reservation/boat/boat-view';
import type { GuideOverlayData } from '../reservation/boat/GuideOverlay';
import { NativeDeckPlan } from './NativeDeckPlan';
import { NavigationPanel, openMapOptions } from './NavigationPanel';

const Scene = lazy(() => import('../reservation/BoatScene').then(module => ({ default: module.BoatScene })));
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
  const dark = useColorScheme() === 'dark'; const { height } = useWindowDimensions();
  const [view, setView] = useState<BoatView>(initialView);
  const [panelHeight, setPanelHeight] = useState(0);
  const level = shipDecks.find(deck => deck.id === map.deck)!.level;
  const guide = useMemo<GuideOverlayData>(() => ({
    route: map.route?.steps.filter(step => step.level === level).flatMap(step => step.points) ?? [],
    here: map.current ? (map.current.level === level ? { ...pointAlong(map.current, map.tracker.metres), radius: 2 } : null)
      : map.from?.level === level ? { x: map.from.x, y: map.from.y, radius: 2 } : null,
    target: map.end?.level === level ? { x: map.end.x, y: map.end.y } : null,
  }), [map.route, map.current, map.tracker.metres, map.from, map.end, level]);
  const selected = useMemo(() => map.target?.kind === 'cabin' ? [map.target.id] : [], [map.target]);
  const bottom = Math.max(inset.bottom, 12) + 60;
  const panelVisible = map.navigation !== 'hidden';
  // No permanent header or phantom navigation space in the camera framing.
  const frameBottom = bottom + 76 + (panelVisible ? panelHeight + 12 : 0);
  const padding = { top: inset.top + 64, bottom: frameBottom, fitBottom: frameBottom };
  useFocusEffect(useCallback(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (map.navigation === 'hidden') return false;
      map.setNavigation(map.navigation === 'expanded' ? 'compact' : 'hidden'); return true;
    });
    return () => subscription.remove();
  }, [map.navigation, map.setNavigation]));
  return <View style={[styles.page, { backgroundColor: c.background }]}>
    {map.sceneStatus !== 'failed' && <View style={[StyleSheet.absoluteFill, { opacity: map.display === '3d' ? 1 : 0 }]} pointerEvents={map.display === '3d' ? 'auto' : 'none'} accessibilityElementsHidden={map.display !== '3d'}>
      <SceneBoundary onError={map.failScene}><Suspense fallback={<View style={styles.center}><ActivityIndicator color={c.primary} accessibilityLabel="Préparation du navire" /></View>}>
        <Scene deckId={map.deck} cabins={cabins} occupied={empty} selected={selected} compatible={compatible} view={view} onView={setView}
          onSelect={id => map.chooseTarget({ kind: 'cabin', id })} onSelectPoi={id => openMapOptions('place', id)} onSelectDeck={map.setDeck}
          dark={dark} night exploded={false} selectedPoi={map.target?.kind === 'poi' ? map.target.id : null} guide={guide}
          padding={padding} reduceMotion={map.reduceMotion} onReady={map.readyScene} />
      </Suspense></SceneBoundary>
    </View>}
    {map.display === '2d' && <NativeDeckPlan deck={map.deck} guide={guide} top={padding.top} bottom={padding.bottom} onPoi={id => openMapOptions('place', id)} />}
    <View pointerEvents="box-none" style={[styles.top, { top: inset.top + 8 }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={map.display === '3d' ? 'Afficher le plan 2D' : 'Afficher la vue 3D'} accessibilityState={{ disabled: map.sceneStatus === 'failed' }} disabled={map.sceneStatus === 'failed'} onPress={() => map.setDisplay(map.display === '3d' ? '2d' : '3d')} style={({ pressed }) => [styles.mode, { backgroundColor: c.surface, opacity: pressed ? .65 : 1 }]}>
        <Text style={{ color: c.ink, fontSize: 17, fontWeight: '600' }}>{map.sceneStatus === 'failed' ? 'Plan 2D · 3D indisponible' : map.display === '3d' ? 'Plan 2D' : 'Vue 3D'}</Text>
      </Pressable>
      {map.display === '3d' && map.sceneStatus === 'ready' && <RoundButton icon="reset" label="Recentrer le bateau" onPress={() => setView(initialView)} />}
    </View>
    {map.display === '3d' && map.sceneStatus === 'ready' && <View style={[styles.zoom, { top: inset.top + 72 }]}>
      <RoundButton icon="plus" label="Zoomer" disabled={view.zoom >= maxZoom} onPress={() => setView(v => ({ ...v, zoom: Math.min(maxZoom, v.zoom * 1.3) }))} />
      <RoundButton icon="minus" label="Dézoomer" disabled={view.zoom <= minZoom} onPress={() => setView(v => ({ ...v, zoom: Math.max(minZoom, v.zoom / 1.3) }))} />
    </View>}
    {panelVisible && <NavigationPanel key={map.navigation} bottom={bottom + 72} maxHeight={height * .48} onLayout={event => {
      const measured = event.nativeEvent.layout.height; setPanelHeight(previous => Math.abs(previous - measured) < 1 ? previous : measured);
    }} />}
    <View pointerEvents="box-none" style={[styles.bottom, { bottom }]}>
      <DeckButton deck={map.deck} onPress={() => openMapOptions('decks')} />
      <Pressable accessibilityRole="button" accessibilityLabel={panelVisible ? 'Masquer la navigation' : 'Ouvrir la navigation'} accessibilityHint="Scanner un repère ou choisir votre position et une destination" accessibilityState={{ expanded: panelVisible }} onPress={() => map.setNavigation(panelVisible ? 'hidden' : 'expanded')} style={({ pressed }) => [styles.gps, { backgroundColor: c.accent, opacity: pressed ? .65 : 1 }]}>
        <Icon name="compass" color={c.onAccent} size={28} />
      </Pressable>
    </View>
  </View>;
}
const styles = StyleSheet.create({
  page: { flex: 1 }, center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  top: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, zIndex: 5 },
  mode: { minHeight: 48, borderRadius: 24, paddingHorizontal: 18, paddingVertical: 12, justifyContent: 'center', flexShrink: 1 },
  zoom: { position: 'absolute', right: 16, gap: 8, zIndex: 5 },
  bottom: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, zIndex: 10 },
  gps: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
});
