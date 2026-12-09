import React, { Component, Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Switch, Text, useColorScheme, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { cabins as planCabins, shipDecks, crossingPrice, formatPrice, type Cabin, type ShipDeckId } from '@corsica/shared';
import { useBoat } from '../../lib/boat-context';
import { useReservation } from '../../lib/reservation-context';
import { useColors } from '../../theme';
import { Action, Body } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { Panel, RoundButton } from './components';
import { initialBoatView, maxZoom, minZoom, planTilt, toX, toZ, type BoatView } from './boat/boat-view';
import { shipPois } from './boat/ship-pois';
import { ShipPlacesList, poiIcon } from './boat/ShipPlacesList';

const Scene = lazy(() => import('./BoatScene').then(module => ({ default: module.BoatScene })));
const defaultView = initialBoatView;
class SceneBoundary extends Component<{ children: React.ReactNode; onFallback: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 20 }}><Text style={{ color: '#252B6A', fontSize: 18, textAlign: 'center' }}>La 3D nécessite la nouvelle version native de l’app. Vos cabines restent accessibles dans la liste.</Text><Action title="Choisir dans la liste" onPress={this.props.onFallback} /></View> : this.props.children; }
}
function nearestGroup(cabins: Cabin[], count: number) {
  let best: Cabin[] = []; let score = Infinity;
  for (const anchor of cabins) {
    const candidates = cabins.filter(c => c.deck === anchor.deck).sort((a,b) => Math.hypot(a.x-anchor.x,a.y-anchor.y)-Math.hypot(b.x-anchor.x,b.y-anchor.y)).slice(0,count);
    if (candidates.length < count) continue;
    const distance = candidates.reduce((n,c) => n + Math.hypot(c.x-anchor.x,c.y-anchor.y),0);
    if (distance < score) { score = distance; best = candidates; }
  }
  return best;
}
export default function CabinSelectionScreen() {
  const c = useColors(); const dark = useColorScheme() === 'dark'; const inset = useSafeAreaInsets();
  const { state, error, loading, group, refresh } = useBoat();
  const { sailing, search, selected, setSelected } = useReservation();
  const [deckId, setDeckId] = useState<ShipDeckId>('5');
  const [view, setView] = useState<BoatView>(defaultView);
  const [list, setList] = useState(false);
  const [panel, setPanel] = useState<'decks' | 'filters' | 'group' | 'places' | null>(null);
  const [focusedPoi, setFocusedPoi] = useState<string | null>(null);
  const [reduceMotion, setReduceMotion] = useState(false);
  const lastCabinDeck = useRef<ShipDeckId>('5');
  const lastCabinView = useRef<BoatView>({ ...defaultView });
  const [focused, setFocused] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [exploded, setExploded] = useState(false);
  const [windowOnly, setWindowOnly] = useState(false);
  const [adaptedOnly, setAdaptedOnly] = useState(search.accessible);
  const [message, setMessage] = useState('');
  const cabins = state?.cabins ?? planCabins;
  const occupiedList = useMemo(() => state?.occupiedCabinIds ?? [], [state?.occupiedCabinIds]);
  const occupied = useMemo(() => new Set(occupiedList), [occupiedList]);
  const allowed = useMemo(() => cabins.filter(cabin => (!windowOnly || cabin.window) && (!(adaptedOnly || search.accessible) || cabin.accessible)), [cabins, windowOnly, adaptedOnly, search.accessible]);
  const compatibleIds = useMemo(() => allowed.map(c => c.id), [allowed]);
  const allowedIds = useMemo(() => new Set(compatibleIds), [compatibleIds]);
  const available = allowed.filter(c => !occupied.has(c.id));
  const index = shipDecks.findIndex(d => d.id === deckId);
  const deck = shipDecks[index]!;
  const poi = shipPois.find(item => item.id === focusedPoi);
  const planView = view.tilt > 1.5;
  const current = cabins.find(cabin => cabin.id === focused);
  const onDeck = cabins.filter(cabin => String(cabin.deck) === deckId);
  const selectedCabins = cabins.filter(cabin => selected.includes(cabin.id));
  const cabinPrice = selectedCabins.reduce((sum,cabin) => sum + cabin.priceCents,0);
  const total = cabinPrice + (sailing ? crossingPrice(sailing, search) : 0);
  const people = search.adults + search.children + search.babies;
  const enough = selectedCabins.reduce((sum,cabin) => sum + cabin.capacity,0) >= people;
  useEffect(() => {
    if (!state) return;
    setSelected(ids => {
      const valid = ids.filter(id => !state.occupiedCabinIds.includes(id));
      return valid.length === ids.length ? ids : valid;
    });
  }, [state?.occupiedCabinIds, setSelected]);
  useEffect(() => { AccessibilityInfo.isScreenReaderEnabled().then(enabled => { if (enabled) setList(true); }); }, []);
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then(value => { if (mounted) setReduceMotion(value); });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => { mounted = false; subscription.remove(); };
  }, []);
  function pick(id: string) {
    const cabin = cabins.find(c => c.id === id); if (!cabin) return;
    setFocused(id); setFocusedPoi(null); setExpanded(false); setMessage('');
    if (occupied.has(id) || !allowedIds.has(id)) return;
    setSelected(ids => {
      if (ids.includes(id)) return ids;
      const slots = Math.max(Math.ceil(people / 4), ids.length);
      if (slots <= 1) return [id];
      if (ids.length < slots) return [...ids, id];
      const position = Math.max(0, ids.indexOf(focused ?? ''));
      return ids.map((previous, i) => i === position ? id : previous);
    });
    AccessibilityInfo.announceForAccessibility(`Cabine ${id}, pont ${cabin.deck}, ${formatPrice(cabin.priceCents)} sélectionnée.`);
  }
  function changeDeck(next: number) {
    const nextDeck = shipDecks[next];
    if (!nextDeck) return;
    if (nextDeck.cabins) lastCabinDeck.current = nextDeck.id;
    setDeckId(nextDeck.id); setFocused(null); setFocusedPoi(null);
  }
  function locatePoi(id: string) {
    const target = shipPois.find(item => item.id === id); if (!target) return;
    if (deck.cabins && !focusedPoi) {
      lastCabinDeck.current = deckId; lastCabinView.current = { ...view };
    }
    setDeckId(target.deck); setFocused(null); setFocusedPoi(id); setList(false); setPanel(null);
    setView(previous => ({ ...previous, panX: toX(target.x), panZ: toZ(target.y), zoom: 1.85 }));
    AccessibilityInfo.announceForAccessibility(`${target.label}, pont ${target.deck}, emplacement approximatif affiché.`);
  }
  function returnToCabins() {
    changeDeck(shipDecks.findIndex(item => item.id === lastCabinDeck.current));
    setView({ ...lastCabinView.current });
  }
  function suggest(count: number) {
    const proposal = nearestGroup(available,count);
    if (!proposal.length) { setMessage('Aucun ensemble ne correspond sur un même pont. Essayez d’autres filtres.'); return; }
    setSelected(proposal.map(c => c.id)); setDeckId(String(proposal[0]!.deck) as ShipDeckId); setFocused(proposal[0]!.id); setPanel(null); setFocusedPoi(null);
    setMessage(`${count} cabines proposées sur le pont ${proposal[0]!.deck}. Proximité estimée sur le plan de démonstration.`);
  }
  if (!sailing) return <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 20, backgroundColor: c.background }}><Body>Choisissez d’abord une traversée.</Body><Action title="Rechercher une traversée" onPress={() => router.replace('/')} /></View>;
  const scenePadding = { top: inset.top + 200, bottom: Math.max(inset.bottom,16) + (current || poi ? 260 : 135) };
  const bottom = current ? Math.max(inset.bottom,16) + 10 : Math.max(inset.bottom,16) + 16;
  return <View style={{ flex: 1, backgroundColor: dark ? '#101F2A' : '#E5EFF0' }}>
    <StatusBar style={dark ? 'light' : 'dark'} />
    {list ? <FlatList data={onDeck} keyExtractor={item => item.id} contentContainerStyle={{ paddingTop: inset.top + 215, paddingHorizontal: 20, paddingBottom: current ? 380 : 140, gap: 10 }} ListEmptyComponent={<View style={{ padding: 24, backgroundColor: c.surface, borderRadius: 16, gap: 12 }}><Body style={{ fontWeight: '700' }}>{deck.label}</Body><Body muted>Les cabines sont réparties sur les ponts 4, 5 et 6.</Body></View>} renderItem={({ item }) => {
      const taken = occupied.has(item.id); const compatible = allowedIds.has(item.id); const checked = selected.includes(item.id);
      return <Pressable onPress={() => pick(item.id)} accessibilityRole="checkbox" accessibilityState={{ checked, disabled: taken || !compatible }} accessibilityLabel={`Cabine ${item.id}, pont ${item.deck}, ${item.capacity} couchages, ${formatPrice(item.priceCents)}, ${taken ? 'indisponible' : !compatible ? 'ne correspond pas aux filtres' : checked ? 'sélectionnée' : 'disponible'}`} style={{ backgroundColor: checked ? c.accent : c.surface, padding: 18, borderRadius: 14, gap: 8 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}><Text style={{ color: checked ? c.onAccent : c.ink, fontSize: 18, fontWeight: '700' }}>Cabine {item.id}</Text><Text style={{ color: checked ? c.onAccent : c.ink, fontSize: 17, fontWeight: '600' }}>{taken ? 'Indisponible' : formatPrice(item.priceCents)}</Text></View><Text style={{ color: checked ? c.onAccent : c.secondary, fontSize: 14 }}>{item.capacity} couchages · {item.window ? 'Hublot' : 'Intérieure'}{item.accessible ? ' · Adaptée (démo)' : ''}</Text>{!compatible && <Text style={{ color: c.danger, fontSize: 13 }}>Ne correspond pas à vos filtres</Text>}</Pressable>;
    }} /> : <SceneBoundary onFallback={() => setList(true)}><Suspense fallback={<View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 }}><ActivityIndicator color={c.primary} /><Body>Préparation du bateau…</Body></View>}><Scene deckId={deckId} cabins={cabins} occupied={occupiedList} selected={selected} compatible={compatibleIds} view={view} onView={setView} onSelect={pick} dark={dark} exploded={exploded} selectedPoi={focusedPoi} onSelectPoi={locatePoi} padding={scenePadding} reduceMotion={reduceMotion} /></Suspense></SceneBoundary>}
    <View pointerEvents="box-none" style={{ position: 'absolute', top: inset.top + 10, left: 18, right: 18, gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><RoundButton icon="back" label="Retour aux traversées" onPress={() => router.back()} /><View style={{ flex: 1, gap: 4 }}><Text style={{ color: c.ink, fontSize: 20, fontWeight: '700' }}>{sailing.vesselName}</Text><Text style={{ color: c.secondary, fontSize: 12 }}>{sailing.departure} → {sailing.arrival} · Plan schématique</Text></View><RoundButton icon={list ? 'layers' : 'list'} label={list ? 'Afficher le bateau en 3D' : 'Choisir dans la liste accessible'} onPress={() => setList(!list)} /></View>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><Pressable accessibilityRole="button" accessibilityLabel={`Pont ${deck.id}, ${deck.label}. Choisir un pont`} onPress={() => setPanel('decks')} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 52, borderRadius: 16, paddingHorizontal: 16, gap: 12, backgroundColor: c.surface }}><Icon name="layers" color={c.primary} /><Text style={{ color: c.ink, fontSize: 17, fontWeight: '700', flex: 1 }}>Pont {deck.id}</Text><Text style={{ color: c.secondary, fontSize: 12 }}>{onDeck.length ? `${onDeck.length} cabines` : deck.label}</Text><Icon name="down" size={14} color={c.secondary} /></Pressable><RoundButton icon="filter" label="Filtrer les cabines" onPress={() => setPanel('filters')} /></View>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        {!list && <View style={{ flexDirection: 'row', padding: 3, borderRadius: 12, backgroundColor: c.surface }}>
          {[{ title: '3D', tilt: initialBoatView.tilt, selected: !planView }, { title: 'Plan', tilt: planTilt, selected: planView }].map(mode => <Pressable key={mode.title} accessibilityRole="button" accessibilityLabel={`Vue ${mode.title}`} accessibilityState={{ selected: mode.selected }} onPress={() => setView(previous => ({ ...previous, tilt: mode.tilt }))} style={({ pressed }) => ({ minHeight: 44, minWidth: 54, paddingHorizontal: 12, borderRadius: 9, backgroundColor: mode.selected ? c.primary : 'transparent', opacity: pressed ? .6 : 1, justifyContent: 'center', alignItems: 'center' })}><Text style={{ color: mode.selected ? c.onPrimary : c.ink, fontSize: 15, fontWeight: '600' }}>{mode.title}</Text></Pressable>)}
        </View>}
        <Pressable accessibilityRole="button" accessibilityLabel="À bord : restaurants, services, accès et sorties" onPress={() => setPanel('places')} style={({ pressed }) => ({ minHeight: 48, paddingHorizontal: 15, borderRadius: 12, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.surface, opacity: pressed ? .6 : 1 })}><Icon name="pin" size={19} color={c.ink} /><Text style={{ color: c.ink, fontSize: 15, fontWeight: '600' }}>À bord</Text></Pressable>
      </View>
      {(error || (loading && !state)) && <Pressable onPress={() => void refresh()} accessibilityRole="button" style={{ borderRadius: 12, padding: 12, backgroundColor: c.surface }}><Text style={{ color: error ? c.danger : c.secondary, fontSize: 13 }}>{error ? 'Connexion à l’API nécessaire · toucher pour réessayer' : 'Actualisation des disponibilités…'}</Text></Pressable>}
    </View>
    {!list && <>
      <View style={{ position: 'absolute', left: 16, top: '43%', gap: 8 }}><RoundButton icon="up" label="Pont supérieur" disabled={index >= shipDecks.length-1} onPress={() => changeDeck(index+1)} /><RoundButton icon="down" label="Pont inférieur" disabled={index <= 0} onPress={() => changeDeck(index-1)} /></View>
      <View style={{ position: 'absolute', right: 16, top: '40%', gap: 8 }}><RoundButton icon="plus" label="Zoomer" disabled={view.zoom >= maxZoom} onPress={() => setView(v => ({ ...v, zoom: Math.min(maxZoom,v.zoom*1.3) }))} /><RoundButton icon="minus" label="Dézoomer" disabled={view.zoom <= minZoom} onPress={() => setView(v => ({ ...v, zoom: Math.max(minZoom,v.zoom/1.3) }))} /><RoundButton icon="compass" label="Recentrer, avant du bateau en haut" onPress={() => setView(v => ({ ...defaultView, tilt: v.tilt }))} /><RoundButton icon="layers" label={exploded ? 'Rapprocher les ponts' : 'Écarter les ponts du bateau'} onPress={() => setExploded(!exploded)} /></View>
    </>}
    {!current && !poi && <View style={{ position: 'absolute', bottom, left: 20, right: 20, gap: 12 }}>
      <View style={{ alignSelf: 'flex-start', paddingHorizontal: 14, paddingVertical: 9, backgroundColor: c.surface, borderRadius: 10 }}><Text style={{ color: c.secondary, fontSize: 12 }}>{deck.cabins ? `${planCabins.length} cabines · prix en € au zoom` : deck.label}</Text>{!list && <Text style={{ color: c.secondary, fontSize: 12, marginTop: 4 }}>1 doigt : déplacer · 2 : zoomer / tourner</Text>}<Text style={{ color: c.secondary, fontSize: 11, marginTop: 4 }}>Plan schématique · démonstration</Text></View>
      {!!message && <Text accessibilityLiveRegion="polite" style={{ backgroundColor: c.surface, padding: 14, borderRadius: 12, color: c.ink, fontSize: 14 }}>{message}</Text>}
      {!deck.cabins && !selected.length ? <Action title="Choisir une cabine" onPress={returnToCabins} /> : selected.length ? <View style={{ backgroundColor: c.surface, borderRadius: 18, padding: 16, gap: 12 }}><Body>{selected.length} cabine{selected.length > 1 ? 's' : ''} sélectionnée{selected.length > 1 ? 's' : ''}</Body><Action title={`Continuer · ${formatPrice(total)}`} disabled={!enough || !!error || !state} onPress={() => router.push('/checkout')} /></View> : <Pressable accessibilityRole="button" onPress={() => setPanel('group')} style={{ backgroundColor: c.surface, padding: 18, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}><Icon name="people" color={c.primary} /><View style={{ flex: 1, gap: 4 }}><Text style={{ color: c.ink, fontSize: 16, fontWeight: '700' }}>Voyager ensemble</Text><Text style={{ color: c.secondary, fontSize: 13 }}>Trouver des cabines proches</Text></View><Icon name="chevron" size={16} color={c.secondary} /></Pressable>}
    </View>}
    {poi && <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: c.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 22, paddingBottom: Math.max(inset.bottom,18), gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Icon name={poiIcon[poi.category]} color={c.primary} /><View style={{ flex: 1, gap: 3 }}><Text accessibilityRole="header" style={{ color: c.ink, fontSize: 22, fontWeight: '700' }}>{poi.label}</Text><Text style={{ color: c.secondary, fontSize: 14 }}>Pont {poi.deck}</Text></View><RoundButton icon="close" label="Fermer la fiche du lieu" onPress={() => setFocusedPoi(null)} /></View>
      <Text style={{ color: c.secondary, fontSize: 14, lineHeight: 20 }}>{poi.detail}</Text>
      <Text style={{ color: c.secondary, fontSize: 12 }}>Plan public 2022 · position approximative</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}><Pressable accessibilityRole="button" onPress={() => setPanel('places')} style={{ minHeight: 44, justifyContent: 'center' }}><Text style={{ color: c.primary, fontSize: 15, fontWeight: '600' }}>Autres lieux</Text></Pressable><Pressable accessibilityRole="button" onPress={returnToCabins} style={{ minHeight: 44, justifyContent: 'center' }}><Text style={{ color: c.primary, fontSize: 15, fontWeight: '600' }}>Revenir aux cabines</Text></Pressable></View>
    </View>}
    {current && <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: 24, paddingTop: 16, paddingBottom: bottom, backgroundColor: c.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, gap: 13 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><View style={{ flex: 1, gap: 4 }}><Text accessibilityRole="header" style={{ color: c.ink, fontSize: 24, fontWeight: '700' }}>Cabine {current.id}</Text><Text style={{ color: c.secondary, fontSize: 14 }}>Pont {current.deck} · {current.capacity} couchages · {current.window ? 'Hublot' : 'Intérieure'}</Text></View><RoundButton icon="close" label="Replier la fiche de cabine" onPress={() => setFocused(null)} /></View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text style={{ color: c.secondary, fontSize: 14 }}>{occupied.has(current.id) ? 'Indisponible sur ce départ' : !allowedIds.has(current.id) ? 'Ne correspond pas à vos filtres' : selected.includes(current.id) ? 'Sélectionnée · démonstration' : 'Cabine de démonstration'}</Text><Text style={{ color: c.ink, fontSize: 23, fontWeight: '700' }}>{formatPrice(current.priceCents)}</Text></View>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setExpanded(!expanded)} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8 }}><Text style={{ color: c.primary, fontSize: 14, fontWeight: '600' }}>{expanded ? 'Masquer les détails' : 'Détails et sélection'}</Text><Icon name={expanded ? 'up' : 'down'} size={12} color={c.primary} /></Pressable>
      {expanded && <View style={{ gap: 10 }}><Text style={{ color: c.secondary, fontSize: 13 }}>Capacité et équipements fictifs · emplacement transcrit du plan public, à confirmer avec la compagnie.</Text><Text style={{ color: c.ink, fontSize: 14 }}>Sélection : {selected.join(', ') || 'aucune cabine'}</Text>{selected.includes(current.id) && <Pressable onPress={() => setSelected(ids => ids.filter(id => id !== current.id))} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}><Text style={{ color: c.danger, fontSize: 14 }}>Retirer cette cabine</Text></Pressable>}<Pressable onPress={() => setPanel('group')} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}><Text style={{ color: c.primary, fontSize: 14 }}>Trouver des cabines proches</Text></Pressable></View>}
      {!!message && <Text accessibilityLiveRegion="polite" style={{ color: c.secondary, fontSize: 13 }}>{message}</Text>}
      <View style={{ borderTopWidth: StyleSheet.hairlineWidth, borderColor: c.line, paddingTop: 12, gap: 12 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: c.secondary, fontSize: 12 }}>Traversée {formatPrice(crossingPrice(sailing,search))} + cabines {formatPrice(cabinPrice)}</Text></View><Action title={enough ? `Continuer · ${formatPrice(total)}` : `Choisissez ${Math.ceil(people / 4)} cabines pour vos voyageurs`} disabled={!enough || !selected.length || !!error || !state} onPress={() => router.push('/checkout')} /></View>
    </View>}
    <Panel title={panel === 'places' ? 'À bord du Mega Regina' : panel === 'decks' ? 'Les ponts du bateau' : panel === 'filters' ? 'Vos préférences' : 'Rapprocher vos cabines'} visible={!!panel} onClose={() => setPanel(null)}>
      {panel === 'places' && <ShipPlacesList onChoose={locatePoi} />}
      {panel === 'decks' && [...shipDecks].reverse().map(item => <Pressable key={item.id} accessibilityRole="button" accessibilityState={{ selected: item.id === deckId }} onPress={() => { changeDeck(shipDecks.findIndex(d => d.id === item.id)); setPanel(null); }} style={{ minHeight: 60, flexDirection: 'row', gap: 16, alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.line }}><Text style={{ color: c.ink, fontSize: 20, fontWeight: '700', width: 40 }}>{item.id}</Text><View style={{ flex: 1 }}><Body>{item.label}</Body>{item.cabins && <Text style={{ color: c.secondary, fontSize: 12 }}>{cabins.filter(c => String(c.deck) === item.id).length} cabines</Text>}</View>{item.id === deckId && <Icon name="check" color={c.primary} />}</Pressable>)}
      {panel === 'filters' && <><View style={styles.switchRow}><Body>Avec hublot</Body><Switch accessibilityLabel="Uniquement avec hublot" value={windowOnly} onValueChange={setWindowOnly} /></View><View style={styles.switchRow}><View style={{ flex: 1 }}><Body>Cabine adaptée</Body><Text style={{ color: c.secondary, fontSize: 12 }}>Équipement de démonstration</Text></View><Switch accessibilityLabel="Uniquement les cabines adaptées" value={adaptedOnly || search.accessible} disabled={search.accessible} onValueChange={setAdaptedOnly} /></View><Body muted>{available.length} cabines compatibles disponibles sur le bateau.</Body><Action title="Appliquer les préférences" onPress={() => { setSelected(ids => ids.filter(id => allowedIds.has(id))); setPanel(null); }} /></>}
      {panel === 'group' && <><Body>Groupe {group} · choisissez le nombre de cabines pour ce billet de démonstration.</Body><Body muted>La proposition rapproche les cabines sur un même pont. Elle ne modifie pas les billets des autres participants.</Body>{[1,2,3,4].filter(count => count*4 >= people).map(count => <Action key={count} secondary title={`${count} cabine${count>1?'s':''} proche${count>1?'s':''}`} onPress={() => suggest(count)} />)}<Body muted>Les distances sont estimées sur le plan. Les prix et réservations des autres billets restent séparés.</Body></>}
    </Panel>
  </View>;
}
const styles = StyleSheet.create({ switchRow: { minHeight: 62, flexDirection: 'row', gap: 16, alignItems: 'center', justifyContent: 'space-between' } });
