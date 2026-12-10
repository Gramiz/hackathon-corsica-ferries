import { notify } from '../../lib/notify';
import React, { Component, Suspense, lazy, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Platform, Pressable, Switch, Text, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { cabins as planCabins, shipDecks, type CabinGroupProposal, type CabinSelectionResult, type ShipDeckId } from '@corsica/shared';
import { useBoat } from '../../lib/boat-context';
import { useReservation } from '../../lib/reservation-context';
import { useColors } from '../../theme';
import { Action, Body } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { Panel } from './components';
import { initialBoatView, maxZoom, minZoom, planTilt, toX, toZ, type BoatView } from './boat/boat-view';
import { shipPois } from './boat/ship-pois';
import { ShipPlacesList, poiIcon } from './boat/ShipPlacesList';
import { GroupCabinChooser } from './GroupCabinChooser';
import { CabinList } from './CabinChoice';
import './night-reservation.css';
import { api } from '../../lib/api';

const Scene = lazy(() => import('./BoatScene').then(module => ({ default: module.BoatScene })));
const defaultView = initialBoatView;
class SceneBoundary extends Component<{ children: React.ReactNode; onFallback: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 20 }}><Text style={{ color: '#252B6A', fontSize: 18, textAlign: 'center' }}>Le plan 3D n’a pas pu être affiché. Vous pouvez choisir vos cabines dans la liste.</Text><Action title="Choisir dans la liste" onPress={this.props.onFallback} /></View> : this.props.children; }
}
export default function CabinSelectionScreen({ onComplete, onCancel }: { onComplete?: (result: CabinSelectionResult) => void; onCancel?: () => void } = {}) {
  const c = useColors();
  const { width }=useWindowDimensions(); const desktop=Platform.OS==='web' && width>=1100;
  const compactWide=!desktop && width>=500;
  const defaultCamera = desktop ? { ...defaultView,yaw: .52,tilt: .88,zoom: 1.08 } : compactWide ? { ...defaultView,yaw: .22,tilt: .78,zoom: 1.04 } : { ...defaultView,yaw: -.95,tilt: .86,zoom: 1.1 };
  const { state, error, loading, group, refresh, setDestination, stepFree } = useBoat();
  const { sailing, search, selected, setSelected,selectionContext,acceptSelection } = useReservation();
  const [deckId, setDeckId] = useState<ShipDeckId>('5');
  const [view, setView] = useState<BoatView>(() => ({ ...defaultCamera }));
  const [list, setList] = useState(false);
  const [panel, setPanel] = useState<'decks' | 'filters' | 'group' | 'places' | null>(null);
  const [focusedPoi, setFocusedPoi] = useState<string | null>(null);
  const [reduceMotion, setReduceMotion] = useState(false);
  const lastCabinDeck = useRef<ShipDeckId>('5');
  const lastCabinView = useRef<BoatView>({ ...defaultCamera });
  const previousFraming=useRef(`${desktop}:${compactWide}`);
  useEffect(()=>{
    if(previousFraming.current!==`${desktop}:${compactWide}`) { previousFraming.current=`${desktop}:${compactWide}`; setView({...defaultCamera}); lastCabinView.current={...defaultCamera}; }
  },[desktop,compactWide]);
  const [focused, setFocused] = useState<string | null>(null);
  const [exploded, setExploded] = useState(false);
  const [windowOnly, setWindowOnly] = useState(false);
  const [adaptedOnly, setAdaptedOnly] = useState(search.accessible || stepFree);
  const [message, setMessage] = useState('');
  const [validating,setValidating] = useState(false);
  const continuing = useRef(false);
  const summaryRef=useRef<HTMLElement>(null);
  const [summaryHeight,setSummaryHeight]=useState(180);
  useLayoutEffect(()=>{
    const node=summaryRef.current; if(!node) return;
    const update=()=>setSummaryHeight(previous=>Math.abs(previous-node.getBoundingClientRect().height)<1 ? previous : node.getBoundingClientRect().height);
    const observer=new ResizeObserver(update); observer.observe(node); update();
    return ()=>observer.disconnect();
  },[sailing?.id]);
  const cabins = state?.cabins ?? planCabins;
  const occupiedList = useMemo(() => [...new Set([...(state?.occupiedCabinIds ?? []), ...cabins.filter(cabin => selectionContext && !selectionContext.availableCabinIds.includes(cabin.id)).map(cabin => cabin.id)])], [state?.occupiedCabinIds, cabins, selectionContext]);
  const requiredCount = selectionContext?.requiredCabinCount;
  const occupied = useMemo(() => new Set(occupiedList), [occupiedList]);
  const allowed = useMemo(() => cabins.filter(cabin => (!windowOnly || cabin.window) && (!adaptedOnly || cabin.accessible)), [cabins, windowOnly, adaptedOnly]);
  const compatibleIds = useMemo(() => allowed.map(c => c.id), [allowed]);
  const allowedIds = useMemo(() => new Set(compatibleIds), [compatibleIds]);
  const available = allowed.filter(c => !occupied.has(c.id));
  const deck = shipDecks.find(d => d.id === deckId)!;
  const poi = shipPois.find(item => item.id === focusedPoi);
  const planView = view.tilt > 1.5;
  const current = cabins.find(cabin => cabin.id === focused);
  const onDeck = cabins.filter(cabin => String(cabin.deck) === deckId);
  const selectedCabins = cabins.filter(cabin => selected.includes(cabin.id));
    const people = search.adults + search.children + search.babies;
  const needsAdapted = search.accessible && !selectedCabins.some(cabin => cabin.accessible);
  const enough = (!requiredCount || selected.length === requiredCount) && selectedCabins.reduce((sum,cabin) => sum + cabin.capacity,0) >= people && !needsAdapted;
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
    if (String(cabin.deck)!==deckId) setDeckId(String(cabin.deck) as ShipDeckId);
    setFocused(id); setFocusedPoi(null); setMessage('');
    setView(previous => ({ ...previous,panX: toX(cabin.x+cabin.width/2),panZ: toZ(cabin.y+cabin.height/2),zoom: Math.max(previous.zoom,2.2) }));
  }
  function toggleCabin(id: string) {
    const removing = selected.includes(id);
    if (!removing && (occupied.has(id) || !allowedIds.has(id))) { setMessage('Cette cabine est prise ou ne correspond pas à vos préférences.'); return; }
    if (!removing && selected.length >= (requiredCount ?? 4)) { setMessage(requiredCount ? `Votre réservation prévoit exactement ${requiredCount} cabine${requiredCount > 1 ? 's' : ''}. Retirez une cabine pour la remplacer.` : 'Vous pouvez sélectionner jusqu’à quatre cabines pour cette réservation.'); return; }
    setSelected(ids => removing ? ids.filter(previous => previous!==id) : ids.includes(id) ? ids : [...ids,id]);
    setMessage('');
    AccessibilityInfo.announceForAccessibility(`Cabine ${id} ${removing ? 'retirée de' : 'ajoutée à'} votre sélection.`);
  }
  function applyProposal(proposal: CabinGroupProposal) {
    const chosen = cabins.filter(cabin => proposal.cabinIds.includes(cabin.id));
    if (!state || error || chosen.length!==proposal.cabinIds.length || (requiredCount && chosen.length !== requiredCount) || chosen.some(cabin => occupied.has(cabin.id)) || chosen.reduce((sum,cabin) => sum+cabin.priceCents,0)!==proposal.priceCents) {
      setPanel(null); setMessage('Les disponibilités ont changé. Relancez une recherche de cabines proches.'); return;
    }
    setSelected(proposal.cabinIds); setDeckId(String(proposal.deck) as ShipDeckId); lastCabinDeck.current=String(proposal.deck) as ShipDeckId;
    if (chosen.some(cabin => !cabin.window)) setWindowOnly(false);
    if (chosen.some(cabin => !cabin.accessible)) setAdaptedOnly(false);
    setFocused(null); setFocusedPoi(null); setPanel(null);
    setView({ ...defaultCamera });
    setMessage(`${chosen.length} cabines sélectionnées sur le pont ${proposal.deck}. Vous pouvez modifier ce choix.`);
    AccessibilityInfo.announceForAccessibility(`${chosen.length} cabines sélectionnées, pont ${proposal.deck}.`);
  }
  async function continueSelection() {
    if (continuing.current || !enough || !state || error || !sailing) return;
    if (!selectionContext) { router.push('/checkout'); return; }
    continuing.current = true; setValidating(true);
    try {
      const result = await api<CabinSelectionResult>('/selection/validate','passenger',group,{ method: 'POST',body: JSON.stringify({ contextId: selectionContext.contextId,cabinIds: selected }) });
      acceptSelection(result); if (onComplete) onComplete(result); else router.replace('/confirmation');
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
  if (!sailing) return <main className="night-empty"><Icon name="ferry" size={48} color="#252B6A" /><h1>Votre traversée commence ici.</h1><p>Choisissez un départ pour explorer le bateau et trouver votre cabine.</p><button className="night-primary" onClick={() => router.replace('/')}>Rechercher une traversée</button></main>;
  const capacity=selectedCabins.reduce((sum,cabin) => sum+cabin.capacity,0);
  const ready=!!state && !error && !loading && !validating;
  const padding={ top: desktop ? 100 : 190,bottom: desktop ? 120 : summaryHeight+92,fitBottom: desktop ? 120 : 340,spanX: compactWide ? 36 : undefined,spanY: compactWide ? 14 : undefined,left: desktop ? 350 : 0,right: desktop ? 205 : 0 };
  const closeDetails=() => { setFocused(null); setFocusedPoi(null); };
  const summary=<>
    {!current && !poi && <div className="night-intro"><h1>Votre cabine,<br />votre traversée.</h1><div className="night-passengers"><Icon name="people" size={25} color="currentColor" />{people} voyageur{people>1?'s':''}</div></div>}
    {poi ? <div className="night-detail"><div className="night-detail-heading"><Icon name={poiIcon[poi.category]} size={24} color="#252B6A" /><h2>{poi.label}</h2><button className="night-icon" aria-label="Fermer la fiche du lieu" onClick={closeDetails}><Icon name="close" color="currentColor" /></button></div><p>Pont {poi.deck}</p><p className="night-muted">{poi.detail}</p>{!onComplete && !['access','exit'].includes(poi.category) && <button className="night-primary" onClick={() => { setDestination(`poi:${poi.id}`); router.push('/guidance'); }}>Y aller<Icon name="arrow" color="currentColor" /></button>}<button className="night-link" onClick={returnToCabins}>Revenir aux cabines</button></div> : current ? <div className="night-detail"><div className="night-detail-heading"><h2>Cabine {current.id}</h2><button className="night-icon" aria-label="Fermer la fiche de cabine" onClick={closeDetails}><Icon name="close" color="currentColor" /></button></div><p>Pont {current.deck} · {current.capacity} couchages</p><p className="night-muted">{current.window ? 'Avec hublot' : 'Cabine intérieure'}{current.accessible ? ' · Adaptée (démo)' : ''}</p><div className="night-cabin-price"><span>{occupied.has(current.id) ? 'Déjà prise' : !allowedIds.has(current.id) ? 'Hors préférences' : selected.includes(current.id) ? 'Dans votre sélection' : 'Disponible'}</span>{current.accessible && <strong className="night-pmr-tag"><Icon name="access" size={16} color="currentColor" />PMR</strong>}</div><button className="night-secondary" disabled={!selected.includes(current.id) && (occupied.has(current.id) || !allowedIds.has(current.id) || selected.length>=4)} onClick={() => toggleCabin(current.id)}><Icon name={selected.includes(current.id) ? 'minus' : 'plus'} size={18} color="currentColor" />{selected.includes(current.id) ? 'Retirer cette cabine' : 'Ajouter à ma sélection'}</button></div> : null}
    <button className={`night-pmr ${adaptedOnly ? 'is-on' : ''}`} aria-pressed={adaptedOnly} onClick={() => setAdaptedOnly(value => !value)}><Icon name="access" size={22} color="currentColor" /><span><strong>Accès PMR</strong><small>{adaptedOnly ? 'Seules les cabines adaptées sont proposées' : 'Afficher seulement les cabines adaptées'}</small></span><span className="night-pmr-switch" aria-hidden="true" /></button>
    <div className="night-selection">
      {!!requiredCount && !selected.length && <p className="night-quota">{requiredCount} cabine{requiredCount > 1 ? 's' : ''} à choisir dans votre dossier</p>}
      {!!selected.length && <><p className="night-muted">Vos cabines sélectionnées</p><div className="night-cabin-tags">{selectedCabins.map(cabin => <button key={cabin.id} aria-label={`Voir la cabine sélectionnée ${cabin.id}`} onClick={() => pick(cabin.id)}><Icon name="bed" size={19} color="currentColor" />{cabin.id}</button>)}</div><div className="night-selection-meta"><span><Icon name="layers" size={20} color="currentColor" />{[...new Set(selectedCabins.map(cabin => cabin.deck))].length===1 ? `Pont ${selectedCabins[0]!.deck}` : 'Plusieurs ponts'}</span><span><Icon name="bed" size={20} color="currentColor" />{capacity} couchages</span></div></>}
      {!selected.length && !current && !poi && <p className="night-help">{requiredCount ? `Choisissez les ${requiredCount} cabine${requiredCount > 1 ? 's' : ''} prévues dans votre réservation.` : 'Choisissez une cabine sur le bateau, ou trouvez des cabines proches pour votre groupe.'}</p>}
      {!!message && <p className="night-message night-proposal-message" role="status">{message}</p>}
      {!!selected.length && <div className="night-total"><span className="night-muted">Cabines choisies</span><strong>{selected.length}{requiredCount ? ` / ${requiredCount}` : ''}</strong><small>Déjà comprises dans votre réservation</small></div>}
      {needsAdapted && !!selected.length && <p className="night-message" role="status">Ajoutez au moins une cabine adaptée.</p>}
      {!enough && !!selected.length && !needsAdapted && !requiredCount && <p className="night-message" role="status">Ajoutez une cabine pour accueillir les {people} voyageurs.</p>}
      {!!requiredCount && selected.length !== requiredCount && !!selected.length && <p className="night-message" role="status">Choisissez encore {Math.max(0,requiredCount-selected.length)} cabine(s) pour compléter le dossier.</p>}
      {!!selected.length ? <button className="night-primary" disabled={!enough || !ready} onClick={() => void continueSelection()}>{validating ? 'Vérification…' : selectionContext ? 'Valider ces cabines' : 'Continuer la réservation'}<Icon name="arrow" size={20} color="currentColor" /></button> : <button className="night-primary" onClick={() => setPanel('group')}><Icon name="people" size={21} color="currentColor" />Voyager ensemble</button>}
      <button className="night-link" onClick={() => setPanel('group')}>{selected.length ? 'Modifier la proposition' : 'Trouver des cabines proches'}</button>
    </div>
  </>;
  return <main className={`night-voyage ${list ? 'night-voyage--list' : ''}`}>
    <StatusBar style="light" />
    <div className="night-ocean" aria-hidden="true" />
    <div className="night-scene">{list ? <div className="night-list" style={desktop ? undefined : {bottom:summaryHeight+92}}><CabinList cabins={onDeck} occupied={occupied} compatible={allowedIds} selected={selected} top={20} bottom={24} onInspect={pick} onToggle={toggleCabin} /></div> : <SceneBoundary onFallback={() => setList(true)}><Suspense fallback={<div className="night-loading" role="status"><ActivityIndicator color="#252B6A" /><p>Préparation du navire…</p></div>}><Scene deckId={deckId} cabins={cabins} occupied={occupiedList} selected={selected} compatible={compatibleIds} view={view} onView={setView} onSelect={pick} dark night exploded={exploded} selectedPoi={focusedPoi} onSelectPoi={locatePoi} padding={padding} reduceMotion={reduceMotion} /></Suspense></SceneBoundary>}</div>
    <header className="night-header"><button className="night-icon" aria-label="Retour à l’accueil" onClick={() => onCancel ? onCancel() : router.replace('/')}><Icon name="back" color="currentColor" /></button><a className="night-brand" href="/" onClick={event => { event.preventDefault(); if (onCancel) onCancel(); else router.navigate('/'); }}><Icon name="ferry" size={31} color="#252B6A" /><span>Corsica Ferries</span></a><span className="night-header-route">{sailing.departure}<Icon name="arrow" size={19} color="currentColor" />{sailing.arrival}</span><span className="night-header-ship">{sailing.vesselName}</span><button className="night-header-services" aria-label="À bord" onClick={() => setPanel('places')}><Icon name="pin" size={19} color="currentColor" /><span>À bord</span></button></header>
    <aside ref={summaryRef} className={`night-summary ${current || poi ? 'night-summary--detail' : ''}`} aria-label="Votre sélection de cabines">{summary}</aside>
    <p className="night-mobile-notice">Plan de démonstration</p>
    <nav className="night-decks" aria-label="Ponts du navire"><button className="night-mobile-deck" onClick={() => setPanel('decks')}><Icon name="layers" size={20} color="currentColor" /><span>Pont {deck.id}</span><Icon name="down" size={15} color="currentColor" /></button><div className="night-deck-list">{[...shipDecks].reverse().map(item => <button key={item.id} className={item.id===deckId ? 'is-active' : ''} aria-current={item.id===deckId ? 'true' : undefined} aria-label={`Pont ${item.id}, ${item.label}`} onClick={() => changeDeck(shipDecks.findIndex(next => next.id===item.id))}><span className="night-deck-number">{item.id}</span><span>{item.label}</span></button>)}</div></nav>
    {(error || loading && !state) && <div className="night-connection" role="status">{error ? <><span>Disponibilités à actualiser</span><button onClick={() => void refresh()}>Réessayer</button></> : 'Actualisation des disponibilités…'}</div>}
    <footer className="night-map-footer"><p className="night-disclaimer">Plan de démonstration<br /><span>Disposition et équipements à confirmer</span></p><div className="night-view-controls" role="group" aria-label="Affichage du bateau">{[{label:'Vue 3D',active:!list && !planView,run:() => {setList(false);setView(previous=>({...previous,tilt:defaultCamera.tilt}));}},{label:'Plan',active:!list && planView,run:() => {setList(false);setView(previous=>({...previous,tilt:planTilt}));}},{label:'Liste des cabines',active:list,run:()=>setList(true)}].map(mode=><button key={mode.label} aria-label={mode.label} aria-pressed={mode.active} onClick={mode.run}>{!desktop && mode.label==='Liste des cabines' ? 'Liste' : mode.label}</button>)}</div><div className="night-tools"><button className="night-icon" aria-label="Filtrer les cabines" onClick={() => setPanel('filters')}><Icon name="filter" color="currentColor" /></button>{!list && <><button className="night-icon" aria-label={exploded?'Rapprocher les ponts':'Écarter les ponts'} aria-pressed={exploded} onClick={()=>setExploded(!exploded)}><Icon name="layers" color="currentColor" /></button><button className="night-icon" aria-label="Recentrer le bateau" onClick={()=>setView({...defaultCamera,tilt:view.tilt})}><Icon name="compass" color="currentColor" /></button><button className="night-icon" aria-label="Dézoomer" disabled={view.zoom<=minZoom} onClick={()=>setView(previous=>({...previous,zoom:Math.max(minZoom,previous.zoom/1.3)}))}><Icon name="minus" color="currentColor" /></button><button className="night-icon" aria-label="Zoomer" disabled={view.zoom>=maxZoom} onClick={()=>setView(previous=>({...previous,zoom:Math.min(maxZoom,previous.zoom*1.3)}))}><Icon name="plus" color="currentColor" /></button></>}</div></footer>
    <Panel title={panel==='places'?'À bord du navire':panel==='decks'?'Les ponts du bateau':panel==='filters'?'Vos préférences':'Voyager ensemble'} visible={!!panel} onClose={()=>setPanel(null)}>
      {panel==='places' && <ShipPlacesList onChoose={locatePoi} />}
      {panel==='decks' && [...shipDecks].reverse().map(item=><Pressable key={item.id} accessibilityRole="button" accessibilityState={{selected:item.id===deckId}} onPress={()=>{changeDeck(shipDecks.findIndex(next=>next.id===item.id));setPanel(null);}} style={{minHeight:56,flexDirection:'row',alignItems:'center',gap:16,borderBottomWidth:.5,borderColor:c.line}}><Text style={{color:c.ink,fontSize:21,fontWeight:'700',width:36}}>{item.id}</Text><Body>{item.label}</Body></Pressable>)}
      {panel==='filters' && <><View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',minHeight:56}}><Body>Avec hublot</Body><Switch accessibilityLabel="Uniquement avec hublot" value={windowOnly} onValueChange={setWindowOnly} /></View><View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',minHeight:56}}><Body>Cabine adaptée</Body><Switch accessibilityLabel="Uniquement les cabines adaptées" value={adaptedOnly} onValueChange={setAdaptedOnly} /></View><Body muted>{available.length} cabines compatibles disponibles.</Body><Action title="Appliquer les préférences" onPress={()=>{setSelected(ids=>ids.filter(id=>allowedIds.has(id)));setPanel(null);}} /></>}
      {panel==='group' && <GroupCabinChooser cabins={cabins} occupied={occupiedList} requiredCount={requiredCount} people={people} accessibleRequired={search.accessible} blockedEdges={blockedEdges} onChoose={applyProposal} />}
    </Panel>
  </main>;
}
