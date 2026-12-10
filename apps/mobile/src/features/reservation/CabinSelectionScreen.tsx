import { notify } from '../../lib/notify';
import React, { Component, Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Platform, Pressable, StyleSheet, Switch, Text, useColorScheme, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { cabins as planCabins, cabinTypeKey, countCabinTypes, contextSelectionIssue, describeCabinTypes, shipDecks, crossingPrice, formatPrice, type CabinGroupProposal, type CabinSelectionResult, type ShipDeckId } from '@corsica/shared';
import { useBoat } from '../../lib/boat-context';
import { useReservation } from '../../lib/reservation-context';
import { useTrip } from '../../lib/trip-context';
import { useColors } from '../../theme';
import { Action, Body } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { Panel, RoundButton } from './components';
import { initialBoatView, maxZoom, minZoom, planTilt, toX, toZ, type BoatView } from './boat/boat-view';
import { shipPois } from './boat/ship-pois';
import { ShipPlacesList, poiIcon } from './boat/ShipPlacesList';
import { GroupCabinChooser } from './GroupCabinChooser';
import { CabinDetails, CabinList } from './CabinChoice';
import { api } from '../../lib/api';

const Scene = lazy(() => import('./BoatScene').then(module => ({ default: module.BoatScene })));
const defaultView = initialBoatView;
class SceneBoundary extends Component<{ children: React.ReactNode; onFallback: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 20 }}><Text style={{ color: '#252B6A', fontSize: 18, textAlign: 'center' }}>Le plan 3D n’a pas pu être affiché. Vous pouvez choisir vos cabines dans la liste.</Text><Action title="Choisir dans la liste" onPress={this.props.onFallback} /></View> : this.props.children; }
}
export default function CabinSelectionScreen({ onComplete, onCancel }: { onComplete?: (result: CabinSelectionResult) => void; onCancel?: () => void } = {}) {
  const c = useColors(); const dark = useColorScheme() === 'dark'; const inset = useSafeAreaInsets();
  const { width }=useWindowDimensions(); const desktop=Platform.OS==='web' && width>=1000;
  const defaultCamera = desktop ? { ...defaultView,yaw: -.45 } : defaultView;
  const { state, error, loading, group, refresh } = useBoat();
  const { sailing, search, selected, setSelected,selectionContext,acceptSelection } = useReservation();
  const trip = useTrip();
  const [deckId, setDeckId] = useState<ShipDeckId>('5');
  const [view, setView] = useState<BoatView>(() => ({ ...defaultCamera }));
  const [list, setList] = useState(false);
  const [panel, setPanel] = useState<'decks' | 'filters' | 'group' | 'places' | null>(null);
  const [focusedPoi, setFocusedPoi] = useState<string | null>(null);
  const [reduceMotion, setReduceMotion] = useState(false);
  const lastCabinDeck = useRef<ShipDeckId>('5');
  const lastCabinView = useRef<BoatView>({ ...defaultCamera });
  const [focused, setFocused] = useState<string | null>(null);
  const [headerHeight,setHeaderHeight] = useState(188);
  const [dockHeights,setDockHeights] = useState({ overview: 180,cabin: 320,poi: 260 });
  const measureDock = (kind: 'overview' | 'cabin' | 'poi',height: number) => setDockHeights(previous => Math.abs(previous[kind]-height)<1 ? previous : { ...previous,[kind]: height });
  const [exploded, setExploded] = useState(false);
  const [windowOnly, setWindowOnly] = useState(false);
  const [adaptedOnly, setAdaptedOnly] = useState(search.accessible);
  const [message, setMessage] = useState('');
  const [validating,setValidating] = useState(false);
  const continuing = useRef(false);
  const cabins = state?.cabins ?? planCabins;
  const occupiedList = useMemo(() => [...new Set([...(state?.occupiedCabinIds ?? []), ...cabins.filter(cabin => selectionContext && !selectionContext.availableCabinIds.includes(cabin.id)).map(cabin => cabin.id)])], [state?.occupiedCabinIds, cabins, selectionContext]);
  const requiredCount = selectionContext?.requiredCabinCount;
  const readOnly = !!selectionContext?.readOnly;
  const occupied = useMemo(() => new Set(occupiedList), [occupiedList]);
  const wantedTypes = useMemo(() => selectionContext?.cabinTypes ? countCabinTypes(selectionContext.cabinTypes) : null, [selectionContext]);
  const allowed = useMemo(() => cabins.filter(cabin => (!wantedTypes || wantedTypes.has(cabinTypeKey(cabin))) && (!windowOnly || cabin.window) && (!adaptedOnly || cabin.accessible)), [cabins, windowOnly, adaptedOnly, wantedTypes]);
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
  const needsAdapted = search.accessible && !selectedCabins.some(cabin => cabin.accessible);
  const enough = selectionContext ? !contextSelectionIssue(selectionContext, selected, cabins) : selectedCabins.reduce((sum,cabin) => sum + cabin.capacity,0) >= people && !needsAdapted;
  const blockedEdges = useMemo(() => state?.incidents.filter(incident => incident.active).map(incident => incident.edgeId) ?? [],[state?.incidents]);
  useEffect(() => {
    if (!state) return;
    setSelected(ids => {
      const valid = ids.filter(id => !state.occupiedCabinIds.includes(id));
      return valid.length === ids.length ? ids : valid;
    });
  }, [state?.occupiedCabinIds, setSelected]);
  useEffect(() => {
    // On the web React Native reports true unconditionally: keep the explicit
    // accessible-list button, without replacing the boat for every visitor.
    if (Platform.OS !== 'web') AccessibilityInfo.isScreenReaderEnabled().then(enabled => { if (enabled) setList(true); });
  }, []);
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then(value => { if (mounted) setReduceMotion(value); });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => { mounted = false; subscription.remove(); };
  }, []);
  function pick(id: string) {
    const cabin = cabins.find(item => item.id === id); if (!cabin) return;
    setFocused(id); setFocusedPoi(null); setMessage('');
    setView(previous => ({ ...previous,panX: toX(cabin.x+cabin.width/2),panZ: toZ(cabin.y+cabin.height/2),zoom: Math.max(previous.zoom,2.2) }));
  }
  function toggleCabin(id: string) {
    if (readOnly) { setMessage('Le capitaine du groupe choisit les cabines. Vous pouvez consulter leur emplacement.'); return; }
    const cabin = cabins.find(item => item.id === id); if (!cabin) return;
    const removing = selected.includes(id);
    if (!removing && (occupied.has(id) || !allowedIds.has(id))) { setMessage('Cette cabine est prise ou ne correspond pas à vos préférences.'); return; }
    if (!removing && wantedTypes && selectedCabins.filter(item => cabinTypeKey(item) === cabinTypeKey(cabin)).length >= (wantedTypes.get(cabinTypeKey(cabin)) ?? 0)) { setMessage('Vous avez déjà choisi le nombre prévu pour ce type de cabine. Retirez-en une pour la remplacer.'); return; }
    if (!removing && selected.length >= (requiredCount ?? 4)) { setMessage(requiredCount ? `Votre réservation prévoit exactement ${requiredCount} cabine${requiredCount > 1 ? 's' : ''}. Retirez une cabine pour la remplacer.` : 'Vous pouvez sélectionner jusqu’à quatre cabines pour cette réservation.'); return; }
    setSelected(ids => removing ? ids.filter(previous => previous!==id) : ids.includes(id) ? ids : [...ids,id]);
    setMessage('');
    AccessibilityInfo.announceForAccessibility(`Cabine ${id} ${removing ? 'retirée de' : 'ajoutée à'} votre sélection.`);
  }
  function applyProposal(proposal: CabinGroupProposal) {
    const chosen = cabins.filter(cabin => proposal.cabinIds.includes(cabin.id));
    if (readOnly || !state || error || chosen.length!==proposal.cabinIds.length || (requiredCount && chosen.length !== requiredCount) || chosen.some(cabin => occupied.has(cabin.id)) || chosen.reduce((sum,cabin) => sum+cabin.priceCents,0)!==proposal.priceCents) {
      setPanel(null); setMessage('Les disponibilités ou les tarifs ont changé. Relancez une recherche de cabines proches.'); return;
    }
    if (selectionContext) { const issue = contextSelectionIssue(selectionContext, proposal.cabinIds, cabins); if (issue) { setMessage(issue); setPanel(null); return; } }
    const xs=chosen.map(cabin => toX(cabin.x+cabin.width/2)); const zs=chosen.map(cabin => toZ(cabin.y+cabin.height/2));
    const width=Math.max(...xs)-Math.min(...xs)+1; const depth=Math.max(...zs)-Math.min(...zs)+.5;
    setSelected(proposal.cabinIds); setDeckId(String(proposal.deck) as ShipDeckId); lastCabinDeck.current=String(proposal.deck) as ShipDeckId;
    if (chosen.some(cabin => !cabin.window)) setWindowOnly(false);
    if (chosen.some(cabin => !cabin.accessible)) setAdaptedOnly(false);
    setFocused(chosen[0]!.id); setFocusedPoi(null); setPanel(null);
    setView(previous => ({ ...previous,panX: (Math.min(...xs)+Math.max(...xs))/2,panZ: (Math.min(...zs)+Math.max(...zs))/2,zoom: Math.min(3,Math.max(1,Math.min(14/width,6/depth))) }));
    setMessage(`${chosen.length} cabines sélectionnées sur le pont ${proposal.deck}. Vous pouvez modifier ce choix.`);
    AccessibilityInfo.announceForAccessibility(`${chosen.length} cabines sélectionnées, pont ${proposal.deck}.`);
  }
  async function continueSelection() {
    if (readOnly || continuing.current || !enough || !state || error || !sailing) return;
    if (!selectionContext) { goHome(); return; }
    continuing.current = true; setValidating(true);
    try {
      const result = await api<CabinSelectionResult>('/selection/validate','passenger',group,{ method: 'POST',body: JSON.stringify({ contextId: selectionContext.contextId,cabinIds: selected }) });
      acceptSelection(result); if (onComplete) onComplete(result); else { trip.markRecorded(); await trip.refresh(); goHome(); }
    } catch (issue) { notify.alert('Sélection à vérifier',issue instanceof Error ? issue.message : 'Réessayez après actualisation.'); void refresh(); }
    finally { continuing.current=false; setValidating(false); }
  }
  function changeDeck(next: number) {
    const nextDeck = shipDecks[next];
    if (!nextDeck) return;
    if (deck.cabins && !focusedPoi) lastCabinView.current = { ...view };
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
  if (!sailing) return <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 20, backgroundColor: c.background }}><Body>Ouvrez d’abord votre billet.</Body><Action title="Retour à mon voyage" onPress={goHome} /></View>;
  const scenePadding = { top: inset.top+10+headerHeight+12,bottom: desktop ? 40 : (current ? dockHeights.cabin : poi ? dockHeights.poi : dockHeights.overview+Math.max(inset.bottom,16)+16)+12,fitBottom: desktop ? 40 : Math.max(inset.bottom,16)+165,right: desktop ? 425 : 0 };
  const bottom = current ? Math.max(inset.bottom,16) + 10 : Math.max(inset.bottom,16) + 16;
  return <View style={{ flex: 1, backgroundColor: dark ? '#101F2A' : '#E5EFF0' }}>
    <StatusBar style={dark ? 'light' : 'dark'} />
    {list ? <CabinList cabins={onDeck} occupied={occupied} compatible={allowedIds} selected={selected} top={scenePadding.top} bottom={scenePadding.bottom} onInspect={pick} onToggle={toggleCabin} /> : <SceneBoundary onFallback={() => setList(true)}><Suspense fallback={<View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 }}><ActivityIndicator color={c.primary} /><Body>Préparation du bateau…</Body></View>}><Scene deckId={deckId} cabins={cabins} occupied={occupiedList} selected={selected} compatible={compatibleIds} view={view} onView={setView} onSelect={pick} dark={dark} night exploded={exploded} selectedPoi={focusedPoi} onSelectPoi={locatePoi} padding={scenePadding} reduceMotion={reduceMotion} /></Suspense></SceneBoundary>}
    <View pointerEvents="box-none" onLayout={event => setHeaderHeight(previous => Math.abs(previous-event.nativeEvent.layout.height)<1 ? previous : event.nativeEvent.layout.height)} style={{ position: 'absolute', top: inset.top + 10, left: desktop ? 24 : 18, right: desktop ? undefined : 18,width: desktop ? 470 : undefined, gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><RoundButton icon="back" label="Retour à mon voyage" onPress={() => onCancel ? onCancel() : goHome()} /><View style={{ flex: 1, gap: 4 }}><Text style={{ color: c.ink, fontSize: 20, fontWeight: '700' }}>{sailing.vesselName}</Text><Text style={{ color: c.secondary, fontSize: 12 }}>{sailing.departure} → {sailing.arrival} · Plan schématique</Text></View><RoundButton icon={list ? 'layers' : 'list'} label={list ? 'Afficher le bateau en 3D' : 'Choisir dans la liste accessible'} onPress={() => setList(!list)} /></View>
      {selectionContext?.cabinTypes && <View style={{ backgroundColor: c.surface, padding: 12, borderRadius: 12 }}><Body>{describeCabinTypes(selectionContext.cabinTypes)} · {selected.length}/{requiredCount} choisies</Body></View>}
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><Pressable accessibilityRole="button" accessibilityLabel={`Pont ${deck.id}, ${deck.label}. Choisir un pont`} onPress={() => setPanel('decks')} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 52, borderRadius: 16, paddingHorizontal: 16, gap: 12, backgroundColor: c.surface }}><Icon name="layers" color={c.primary} /><Text style={{ color: c.ink, fontSize: 17, fontWeight: '700', flex: 1 }}>Pont {deck.id}</Text><Text style={{ color: c.secondary, fontSize: 12 }}>{onDeck.length ? `${onDeck.length} cabines` : deck.label}</Text><Icon name="down" size={14} color={c.secondary} /></Pressable><RoundButton icon="filter" label="Filtrer les cabines" onPress={() => setPanel('filters')} /></View>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        {!list && <View style={{ flexDirection: 'row', padding: 3, borderRadius: 12, backgroundColor: c.surface }}>
          {[{ title: '3D', tilt: initialBoatView.tilt, selected: !planView }, { title: 'Plan', tilt: planTilt, selected: planView }].map(mode => <Pressable key={mode.title} accessibilityRole="button" accessibilityLabel={`Vue ${mode.title}`} accessibilityState={{ selected: mode.selected }} onPress={() => setView(previous => ({ ...previous, tilt: mode.tilt }))} style={({ pressed }) => ({ minHeight: 44, minWidth: 54, paddingHorizontal: 12, borderRadius: 9, backgroundColor: mode.selected ? c.primary : 'transparent', opacity: pressed ? .6 : 1, justifyContent: 'center', alignItems: 'center' })}><Text style={{ color: mode.selected ? c.onPrimary : c.ink, fontSize: 15, fontWeight: '600' }}>{mode.title}</Text></Pressable>)}
        </View>}
        <Pressable accessibilityRole="button" accessibilityLabel="À bord : restaurants, services, accès et sorties" onPress={() => setPanel('places')} style={({ pressed }) => ({ minHeight: 48, paddingHorizontal: 15, borderRadius: 12, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.surface, opacity: pressed ? .6 : 1 })}><Icon name="pin" size={19} color={c.ink} /><Text style={{ color: c.ink, fontSize: 15, fontWeight: '600' }}>À bord</Text></Pressable>
        <RoundButton icon="people" label="Trouver des cabines proches pour voyager ensemble" onPress={() => setPanel('group')} />
      </View>
      {(error || (loading && !state)) && <Pressable onPress={() => void refresh()} accessibilityRole="button" style={{ borderRadius: 12, padding: 12, backgroundColor: c.surface }}><Text style={{ color: error ? c.danger : c.secondary, fontSize: 13 }}>{error ? 'Connexion à l’API nécessaire · toucher pour réessayer' : 'Actualisation des disponibilités…'}</Text></Pressable>}
    </View>
    {!list && <>
      <View style={{ position: 'absolute', left: 16, top: '43%', gap: 8 }}><RoundButton icon="up" label="Pont supérieur" disabled={index >= shipDecks.length-1} onPress={() => changeDeck(index+1)} /><RoundButton icon="down" label="Pont inférieur" disabled={index <= 0} onPress={() => changeDeck(index-1)} /></View>
      <View style={{ position: 'absolute', right: desktop ? 436 : 16, top: '40%', gap: 8 }}><RoundButton icon="plus" label="Zoomer" disabled={view.zoom >= maxZoom} onPress={() => setView(v => ({ ...v, zoom: Math.min(maxZoom,v.zoom*1.3) }))} /><RoundButton icon="minus" label="Dézoomer" disabled={view.zoom <= minZoom} onPress={() => setView(v => ({ ...v, zoom: Math.max(minZoom,v.zoom/1.3) }))} /><RoundButton icon="compass" label="Recentrer, avant du bateau en haut" onPress={() => setView(v => ({ ...defaultCamera, tilt: v.tilt }))} /><RoundButton icon="layers" label={exploded ? 'Rapprocher les ponts' : 'Écarter les ponts du bateau'} onPress={() => setExploded(!exploded)} /></View>
    </>}
    {!current && !poi && <View onLayout={event => measureDock('overview',event.nativeEvent.layout.height)} style={{ position: 'absolute', bottom: desktop ? 24 : bottom,left: desktop ? undefined : 20,right: desktop ? 24 : 20,width: desktop ? 380 : undefined,gap: 12 }}>
      <View style={{ alignSelf: 'flex-start', paddingHorizontal: 14, paddingVertical: 9, backgroundColor: c.surface, borderRadius: 10 }}><Text style={{ color: c.secondary, fontSize: 12 }}>{deck.cabins ? `${planCabins.length} cabines · prix en € au zoom` : deck.label}</Text>{!list && <Text style={{ color: c.secondary, fontSize: 12, marginTop: 4 }}>{desktop ? 'Glisser : déplacer · molette : zoomer · clic droit : tourner' : '1 doigt : déplacer · 2 : zoomer / tourner'}</Text>}<Text style={{ color: c.secondary, fontSize: 11, marginTop: 4 }}>Libre · Prise · Sélection jaune · démo</Text></View>
      {!!message && <Text accessibilityLiveRegion="polite" style={{ backgroundColor: c.surface, padding: 14, borderRadius: 12, color: c.ink, fontSize: 14 }}>{message}</Text>}
      {!deck.cabins && !selected.length ? <Action title="Choisir une cabine" onPress={returnToCabins} /> : selected.length ? <View style={{ backgroundColor: c.surface, borderRadius: 18, padding: 16, gap: 12 }}><Body>{selected.length} cabine{selected.length > 1 ? 's' : ''} sélectionnée{selected.length > 1 ? 's' : ''}</Body><Action title={selectionContext ? 'Valider ces cabines' : 'Continuer'} disabled={readOnly || !enough || !!error || !state || validating} onPress={() => void continueSelection()} /></View> : <Pressable accessibilityRole="button" onPress={() => setPanel('group')} style={{ backgroundColor: c.surface, padding: 18, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}><Icon name="people" color={c.primary} /><View style={{ flex: 1, gap: 4 }}><Text style={{ color: c.ink, fontSize: 16, fontWeight: '700' }}>Voyager ensemble</Text><Text style={{ color: c.secondary, fontSize: 13 }}>Trouver des cabines proches</Text></View><Icon name="chevron" size={16} color={c.secondary} /></Pressable>}
    </View>}
    {poi && <View onLayout={event => measureDock('poi',event.nativeEvent.layout.height)} style={{ position: 'absolute', bottom: desktop ? 24 : 0,left: desktop ? undefined : 0,right: desktop ? 24 : 0,width: desktop ? 380 : undefined,backgroundColor: c.surface,borderRadius: desktop ? 16 : undefined,borderTopLeftRadius: desktop ? 16 : 24,borderTopRightRadius: desktop ? 16 : 24, padding: 22, paddingBottom: Math.max(inset.bottom,18), gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Icon name={poiIcon[poi.category]} color={c.primary} /><View style={{ flex: 1, gap: 3 }}><Text accessibilityRole="header" style={{ color: c.ink, fontSize: 22, fontWeight: '700' }}>{poi.label}</Text><Text style={{ color: c.secondary, fontSize: 14 }}>Pont {poi.deck}</Text></View><RoundButton icon="close" label="Fermer la fiche du lieu" onPress={() => setFocusedPoi(null)} /></View>
      <Text style={{ color: c.secondary, fontSize: 14, lineHeight: 20 }}>{poi.detail}</Text>
      <Text style={{ color: c.secondary, fontSize: 12 }}>Plan public 2022 · position approximative</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}><Pressable accessibilityRole="button" onPress={() => setPanel('places')} style={{ minHeight: 44, justifyContent: 'center' }}><Text style={{ color: c.primary, fontSize: 15, fontWeight: '600' }}>Autres lieux</Text></Pressable><Pressable accessibilityRole="button" onPress={returnToCabins} style={{ minHeight: 44, justifyContent: 'center' }}><Text style={{ color: c.primary, fontSize: 15, fontWeight: '600' }}>Revenir aux cabines</Text></Pressable></View>
    </View>}
    {current && <CabinDetails cabin={current} selected={selected.includes(current.id)} taken={occupied.has(current.id)} compatible={allowedIds.has(current.id)} selectedCabins={selectedCabins} total={total} enough={enough} ready={!readOnly && !!state && !error && !loading && !validating} needsAdapted={needsAdapted} desktop={desktop} bottom={desktop ? 18 : Math.max(inset.bottom,16)+8} onClose={() => setFocused(null)} onToggle={() => toggleCabin(current.id)} onInspect={pick} onGroup={() => setPanel('group')} onContinue={() => void continueSelection()} onLayout={event => measureDock('cabin',event.nativeEvent.layout.height)} />}
    <Panel title={panel === 'places' ? 'À bord du Mega Serena' : panel === 'decks' ? 'Les ponts du bateau' : panel === 'filters' ? 'Vos préférences' : 'Voyager ensemble'} visible={!!panel} onClose={() => setPanel(null)}>
      {panel === 'places' && <ShipPlacesList onChoose={locatePoi} />}
      {panel === 'decks' && [...shipDecks].reverse().map(item => <Pressable key={item.id} accessibilityRole="button" accessibilityState={{ selected: item.id === deckId }} onPress={() => { changeDeck(shipDecks.findIndex(d => d.id === item.id)); setPanel(null); }} style={{ minHeight: 60, flexDirection: 'row', gap: 16, alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.line }}><Text style={{ color: c.ink, fontSize: 20, fontWeight: '700', width: 40 }}>{item.id}</Text><View style={{ flex: 1 }}><Body>{item.label}</Body>{item.cabins && <Text style={{ color: c.secondary, fontSize: 12 }}>{cabins.filter(c => String(c.deck) === item.id).length} cabines</Text>}</View>{item.id === deckId && <Icon name="check" color={c.primary} />}</Pressable>)}
      {panel === 'filters' && <><View style={styles.switchRow}><Body>Avec hublot</Body><Switch accessibilityLabel="Uniquement avec hublot" value={windowOnly} onValueChange={setWindowOnly} /></View><View style={styles.switchRow}><View style={{ flex: 1 }}><Body>Cabine adaptée</Body><Text style={{ color: c.secondary, fontSize: 12 }}>Équipement de démonstration</Text></View><Switch accessibilityLabel="Uniquement les cabines adaptées" value={adaptedOnly} onValueChange={setAdaptedOnly} /></View>{search.accessible && <Body muted>Votre réservation doit contenir au moins une cabine adaptée.</Body>}<Body muted>{available.length} cabines compatibles disponibles sur le bateau.</Body><Action title="Appliquer les préférences" onPress={() => { setSelected(ids => ids.filter(id => allowedIds.has(id))); setPanel(null); }} /></>}
      {panel === 'group' && <GroupCabinChooser types={selectionContext?.cabinTypes} cabins={cabins} occupied={occupiedList} requiredCount={requiredCount} people={people} accessibleRequired={search.accessible} blockedEdges={blockedEdges} onChoose={applyProposal} />}

    </Panel>
  </View>;
}
const styles = StyleSheet.create({ switchRow: { minHeight: 62, flexDirection: 'row', gap: 16, alignItems: 'center', justifyContent: 'space-between' } });

// Retour à l'accueil sans empiler un second écran d'accueil.
function goHome() { if (router.canGoBack()) router.back(); else router.replace('/'); }
