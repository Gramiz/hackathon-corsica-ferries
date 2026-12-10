import React, { Component, Suspense, lazy, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { router } from 'expo-router';
import {
  cabins as planCabins, cabinTypeKey, cabinTypeLabel, contextSelectionIssue, countCabinTypes, describeCabinTypes, initialsOf, proposeNeighbourCabins, proposeTypedNeighbours, shipDecks,
  type CabinTypeKey,
  type CabinSelectionResult, type NeighbourProposal, type SelectionMember, type ShipDeckId,
} from '@corsica/shared';
import { useBoat } from '../../lib/boat-context';
import { useReservation } from '../../lib/reservation-context';
import { useTrip } from '../../lib/trip-context';
import { api } from '../../lib/api';
import { Icon } from '../../components/Icon';
import { SiteHeader } from '../../components/SiteHeader';
import { initialBoatView, maxZoom, minZoom, planTilt, type BoatView } from './boat/boat-view';
import { cabinState } from './boat/CabinMeshes';
import { DeckPlan2D } from './DeckPlan2D';
import './cabin-selection.css';

const Scene = lazy(() => import('./BoatScene').then(module => ({ default: module.BoatScene })));
class SceneBoundary extends Component<{ children: React.ReactNode; onFallback: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <div className="cs-fallback"><p>Le navire en 3D n’a pas pu être affiché sur cet appareil.</p><button className="cf-btn" onClick={this.props.onFallback}>Afficher le plan 2D</button></div> : this.props.children; }
}
const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? 's' : ''}`;
function useMedia(query: string) {
  const [matches, setMatches] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => { const media = window.matchMedia(query); const update = () => setMatches(media.matches); update(); media.addEventListener('change', update); return () => media.removeEventListener('change', update); }, [query]);
  return matches;
}

export default function CabinSelectionScreen({ onComplete, onCancel }: { onComplete?: (result: CabinSelectionResult) => void; onCancel?: () => void } = {}) {
  const trip = useTrip();
  const { selectionContext: context, selected, setSelected, openSelection, closeSelection, acceptSelection } = useReservation();
  const { state, error: boatError, refresh: refreshBoat } = useBoat();
  const desktop = useMedia('(min-width: 900px)');
  const reduceMotion = useMedia('(prefers-reduced-motion: reduce)');
  const defaultCamera = useMemo<BoatView>(() => desktop ? { ...initialBoatView, yaw: .52, tilt: .9, zoom: 1.02 } : { ...initialBoatView, yaw: -.95, tilt: .86, zoom: 1.05 }, [desktop]);
  const [view, setView] = useState<BoatView>(defaultCamera);
  useEffect(() => { setView(previous => ({ ...defaultCamera, tilt: previous.tilt > 1.5 ? planTilt : defaultCamera.tilt })); }, [defaultCamera]);
  const [mode, setMode] = useState<'3d' | '2d'>('3d');
  const [deckId, setDeckId] = useState<ShipDeckId>('5');
  const [exploded, setExploded] = useState(false);
  const [focused, setFocused] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [validating, setValidating] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [zoom2d, setZoom2d] = useState(1);
  const [linked, setLinked] = useState<NeighbourProposal['linked'] | null>(null);
  const [candidates, setCandidates] = useState<string[]>([]);
  const [proposal, setProposal] = useState<string[]>([]);
  const sheet = useRef<HTMLElement>(null);
  const [sheetHeight, setSheetHeight] = useState(150);

  // Contexte du moteur de réservation : chargé ici si la page est ouverte directement.
  useEffect(() => {
    if (context || trip.loading) return;
    let active = true;
    trip.loadSelection().then(next => { if (active) openSelection(next); }).catch(issue => { if (active) setLoadError(issue instanceof Error ? issue.message : 'Votre billet est indisponible.'); });
    return () => { active = false; };
  }, [context, trip.loading, trip.ref]);
  const readOnly = !!context?.readOnly;
  const group = context?.mode === 'group';
  const required = context?.requiredCabinCount ?? 0;
  // Types de cabine enregistrés au billet (hublot, PMR) : le plan ne propose que ceux-là.
  const types = useMemo(() => context?.cabinTypes ?? [], [context]);
  const wanted = useMemo(() => countCabinTypes(types), [types]);
  const typed = !readOnly && required > 0 && types.length === required;
  // Ouvre le pont des cabines déjà choisies (ou de celles des proches).
  useEffect(() => {
    if (!context) return;
    const first = [...(context.currentCabinIds ?? []), ...(context.fixedCabinIds ?? []), ...(trip.view?.linked?.cabinIds ?? [])].map(id => planCabins.find(cabin => cabin.id === id)).find(Boolean);
    if (first) setDeckId(String(first.deck) as ShipDeckId);
  }, [context?.contextId]);
  // Dossier déjà lié (cas Julie) : on recharge ses cabines à l'ouverture.
  useEffect(() => {
    const ref = trip.view?.linked?.ref;
    if (!context || group || !ref) return;
    void linkReservation(ref, false);
  }, [context?.contextId]);
  useLayoutEffect(() => {
    const node = sheet.current; if (!node || desktop) return;
    const update = () => setSheetHeight(Math.round(node.getBoundingClientRect().height));
    const observer = new ResizeObserver(update); observer.observe(node); update();
    return () => observer.disconnect();
  }, [desktop, context?.contextId]);

  const catalog = state?.cabins ?? planCabins;
  const available = useMemo(() => new Set(context?.availableCabinIds ?? []), [context]);
  const groupMembers = trip.view?.group?.members ?? [];
  const mine = useMemo(() => new Set(trip.view?.cabins.map(cabin => cabin.id) ?? []), [trip.view]);
  // Cabines des proches (violet) : invités du groupe, dossier lié ; en lecture seule, tout le groupe sauf moi.
  const { relatives, owners } = useMemo(() => {
    const relatives = new Map<string, string>(); const owners = new Map<string, string>();
    for (const member of context?.members ?? []) for (const id of member.fixedCabinIds) { relatives.set(id, member.initials); owners.set(id, member.holderName); }
    if (readOnly) for (const member of groupMembers) for (const id of member.cabinIds) if (!mine.has(id)) { relatives.set(id, member.initials); owners.set(id, member.holderName); }
    if (linked) for (const id of linked.cabinIds) { relatives.set(id, initialsOf(linked.holderName)); owners.set(id, linked.holderName); }
    return { relatives, owners };
  }, [context, readOnly, groupMembers, mine, linked]);
  const shown = useMemo(() => readOnly ? [...mine] : selected, [readOnly, mine, selected]);
  const selectedSet = useMemo(() => new Set(shown), [shown]);
  const occupiedList = useMemo(() => catalog.filter(cabin => !available.has(cabin.id) && !selectedSet.has(cabin.id) && !relatives.has(cabin.id)).map(cabin => cabin.id), [catalog, available, selectedSet, relatives]);
  const occupied = useMemo(() => new Set(occupiedList), [occupiedList]);
  const compatibleList = useMemo(() => catalog.filter(cabin => !typed || wanted.has(cabinTypeKey(cabin))).map(cabin => cabin.id), [catalog, typed, wanted]);
  const chosenOf = (key: CabinTypeKey) => selectedCabinsOf(key).length;
  function selectedCabinsOf(key: CabinTypeKey) { return catalog.filter(cabin => selected.includes(cabin.id) && cabinTypeKey(cabin) === key); }
  const compatible = useMemo(() => new Set(compatibleList), [compatibleList]);
  const highlightSet = useMemo(() => new Set(candidates.filter(id => available.has(id) && !selectedSet.has(id))), [candidates, available, selectedSet]);
  const relativesRecord = useMemo(() => Object.fromEntries(relatives), [relatives]);
  const highlightList = useMemo(() => [...highlightSet], [highlightSet]);
  const deck = shipDecks.find(item => item.id === deckId)!;
  const onDeck = useMemo(() => catalog.filter(cabin => String(cabin.deck) === deckId), [catalog, deckId]);
  const selectedCabins = catalog.filter(cabin => selected.includes(cabin.id));
  const issue = context && !readOnly && selected.length === required ? contextSelectionIssue(context, selected) : null;
  const canValidate = !!context && !readOnly && required > 0 && selected.length === required && !issue && !validating;
  const focusedCabin = catalog.find(cabin => cabin.id === focused);
  const sailing = context?.journey.sailing;
  const linkedDeckFree = (deckLevel: string) => catalog.filter(cabin => String(cabin.deck) === deckLevel && available.has(cabin.id) && !selectedSet.has(cabin.id)).length;

  function say(text: string) { setMessage(text); if (text) AccessibilityInfo.announceForAccessibility(text); }
  function changeDeck(id: ShipDeckId) { setDeckId(id); setFocused(null); }
  function toggleCabin(id: string) {
    const cabin = catalog.find(item => item.id === id); if (!cabin || !context) return;
    setFocused(id);
    if (String(cabin.deck) !== deckId) setDeckId(String(cabin.deck) as ShipDeckId);
    if (readOnly) { say(mine.has(id) ? `Cabine ${id} : la vôtre, choisie par le capitaine.` : relatives.has(id) ? `Cabine ${id} : ${owners.get(id)}.` : 'Seul le capitaine du groupe choisit les cabines.'); return; }
    if (selected.includes(id)) { setSelected(ids => ids.filter(item => item !== id)); say(`Cabine ${id} retirée de votre sélection.`); return; }
    if (relatives.has(id)) { say(`Cabine ${id} : déjà attribuée à ${owners.get(id)}.`); return; }
    if (!available.has(id)) { say(`La cabine ${id} est déjà réservée.`); return; }
    if (!required) { say('Ce billet ne comprend pas de cabine à choisir.'); return; }
    const key = cabinTypeKey(cabin);
    if (!compatible.has(id)) { say(`La cabine ${id} est ${cabinTypeLabel(key)} : votre billet prévoit ${describeCabinTypes(types)}.`); return; }
    if (typed && chosenOf(key) >= (wanted.get(key) ?? 0)) { const count = wanted.get(key) ?? 0; say(`Vous avez déjà ${count > 1 ? `vos ${count} cabines` : 'votre cabine'} ${cabinTypeLabel(key, count)}. Retirez-en une pour la remplacer.`); return; }
    if (selected.length >= required) { say(`Vous avez déjà choisi ${plural(required, 'cabine')}. Retirez-en une pour la remplacer.`); return; }
    setSelected(ids => [...ids, id]);
    say(`Cabine ${id} ajoutée : ${selected.length + 1} / ${required}.`);
  }
  async function linkReservation(ref: string, announce = true) {
    if (!context) return;
    try {
      const result = await api<NeighbourProposal>(`/selection/neighbours?ref=${encodeURIComponent(context.reservationId)}&linked=${encodeURIComponent(ref.trim())}&count=${Math.max(1, required)}`, 'passenger', 'CORSICA');
      setLinked(result.linked); setCandidates(result.candidates); setProposal(result.proposal);
      const first = planCabins.find(cabin => cabin.id === result.linked.cabinIds[0]);
      if (first) changeDeck(String(first.deck) as ShipDeckId);
      if (announce) say(result.linked.cabinIds.length ? `Cabines de ${result.linked.holderName} affichées en violet : ${result.linked.cabinIds.join(', ')}.` : `${result.linked.holderName} n’a pas encore choisi de cabine.`);
      return result;
    } catch (failure) { if (announce) throw failure; }
  }
  function applyProposal() {
    if (!context) return;
    let ids = proposal.filter(id => available.has(id));
    if (group || !ids.length) {
      // Voisines des proches, en respectant le type de chaque cabine du billet.
      const anchors = [...relatives.keys()];
      const free = context.availableCabinIds.filter(id => !relatives.has(id));
      const result = typed ? proposeTypedNeighbours(anchors, types, free, catalog) : proposeNeighbourCabins(anchors, required, free, catalog);
      ids = result.proposal; setCandidates(result.candidates);
    }
    if (!ids.length) { say('Aucune cabine voisine libre : choisissez sur le plan.'); return; }
    setSelected(ids.slice(0, required));
    const first = planCabins.find(cabin => cabin.id === ids[0]);
    if (first) changeDeck(String(first.deck) as ShipDeckId);
    const who = linked?.holderName ?? 'vos proches';
    say(`${plural(Math.min(ids.length, required), 'cabine')} voisine${ids.length > 1 ? 's' : ''} de ${who} sélectionnée${ids.length > 1 ? 's' : ''} : ${ids.slice(0, required).join(', ')}. Vous pouvez modifier ce choix.`);
  }
  async function validate() {
    if (!context || !canValidate) return;
    setValidating(true); setMessage('');
    try {
      const body = { contextId: context.contextId, cabinIds: selected, ...(group ? {} : { linkedRef: linked?.ref ?? null }) };
      const result = await api<CabinSelectionResult>('/selection/validate', 'passenger', 'CORSICA', { method: 'POST', body: JSON.stringify(body) });
      acceptSelection(result);
      if (onComplete) { onComplete(result); return; }
      trip.markRecorded(); await trip.refresh(); void refreshBoat();
      closeSelection(); goHome();
    } catch (failure) {
      say(failure instanceof Error ? failure.message : 'L’enregistrement a échoué. Réessayez.');
      // Disponibilités à jour : on garde les cabines encore libres.
      try { const next = await trip.loadSelection(); const keep = selected.filter(id => next.availableCabinIds.includes(id)); openSelection(next); setSelected(keep); } catch { /* le message reste affiché */ }
    } finally { setValidating(false); }
  }
  function back() { if (onCancel) onCancel(); else { closeSelection(); goHome(); } }
  function showMode(next: '3d' | '2d') {
    setMode(next);
    setView(previous => ({ ...previous, tilt: next === '2d' ? planTilt : defaultCamera.tilt }));
  }

  // Dans une iframe (/embed), la page hôte garde son propre en-tête.
  const embedded = !!onComplete;
  if (!context) return <div className="cs-page">{!embedded && <SiteHeader current={false} />}<main className="cs-empty">
    {loadError ? <><h1>Plan indisponible</h1><p>{loadError}</p><button className="cf-btn" onClick={back}>Revenir à mon billet</button></> : <><div className="cs-spinner" aria-hidden="true" /><p role="status">Préparation du navire…</p></>}
  </main></div>;

  const padding = desktop ? { top: 92, bottom: 76, fitBottom: 76, spanX: 34, spanY: 15 } : { top: 136, bottom: sheetHeight + 56, fitBottom: sheetHeight + 56 };
  const counter = <div className="cs-counter" aria-live="polite">
    <div className="cs-counter-figure"><strong>{readOnly ? mine.size : selected.length}</strong><span>/ {readOnly ? (trip.view?.reservation.cabinCount ?? 0) : required}</span></div>
    <div className="cs-counter-text"><span>{readOnly ? 'cabines attribuées à votre billet' : (required > 1 ? 'cabines choisies' : 'cabine choisie')}</span>
      {!readOnly && required > 0 && <span className="cs-progress" aria-hidden="true"><span style={{ width: `${Math.min(100, selected.length / required * 100)}%` }} /></span>}</div>
  </div>;
  const pills = !!shown.length && <ul className="cs-pills" aria-label="Cabines sélectionnées">{catalog.filter(cabin => selectedSet.has(cabin.id)).map(cabin => <li key={cabin.id}>
    <button onClick={() => { changeDeck(String(cabin.deck) as ShipDeckId); setFocused(cabin.id); }} aria-label={`Voir la cabine ${cabin.id}, pont ${cabin.deck}`}><strong>{cabin.id}</strong><span>Pont {cabin.deck}</span></button>
    {!readOnly && <button className="cs-pill-remove" aria-label={`Retirer la cabine ${cabin.id}`} onClick={() => toggleCabin(cabin.id)}><Icon name="close" size={16} color="currentColor" /></button>}
  </li>)}</ul>;
  const validateButton = !readOnly && required > 0 && <button className="cf-btn cs-validate" disabled={!canValidate} onClick={() => void validate()}>
    {validating ? 'Enregistrement…' : 'Valider'}<Icon name="check" size={20} color="currentColor" />
  </button>;

  return <div className="cs-page">
    {!embedded && <SiteHeader current={false} />}
    <div className="cs-stage" style={desktop ? undefined : { ["--cs-sheet" as string]: `${sheetHeight}px` } as React.CSSProperties}>
      <aside ref={sheet} className={`cs-panel ${sheetOpen ? 'is-open' : ''}`} aria-label="Votre choix de cabines">
        {!desktop && <button className="cs-sheet-handle" aria-expanded={sheetOpen} onClick={() => setSheetOpen(open => !open)}><span aria-hidden="true" />{sheetOpen ? 'Réduire' : 'Détails, filtres et voyager ensemble'}</button>}
        <div className="cs-panel-head">
          <button className="cf-link cf-link--quiet cs-back" onClick={back}><Icon name="back" size={16} color="currentColor" />Mon billet</button>
          <h1>{readOnly ? 'Les cabines du groupe' : 'Choisissez vos cabines'}</h1>
          {typed && <p className="cs-booked">Votre billet prévoit {describeCabinTypes(types)}. Choisissez leurs numéros sur le plan.</p>}
          {sailing && <div className="cs-route">{sailing.departure} <Icon name="arrow" size={14} color="currentColor" /> {sailing.arrival} · {sailing.vesselName}</div>}
        </div>
        {readOnly && <div className="cs-note cs-note--group"><Icon name="people" size={18} color="currentColor" />{groupMembers.find(member => member.captain)?.holderName ?? 'Le capitaine'} choisit les cabines pour tout le groupe. Vous consultez le plan.</div>}
        {!readOnly && required === 0 && <p className="cs-note">Ce billet ne comprend pas de cabine à choisir. Vous pouvez explorer le navire.</p>}
        {counter}
        {typed && <ul className="cs-types" aria-label="Cabines prévues à votre billet">{[...wanted].map(([key, count]) => {
          const done = chosenOf(key);
          return <li key={key} className={done >= count ? 'is-done' : ''}>
            <Icon name={key.startsWith('pmr') ? 'access' : key === 'hublot' ? 'window' : 'bed'} size={16} color="currentColor" />
            <span>{count > 1 ? 'Cabines' : 'Cabine'} {cabinTypeLabel(key, count)}</span><strong>{done} / {count}</strong>
          </li>;
        })}</ul>}
        {pills}
        {issue && selected.length === required && <p className="cs-note cs-note--warn" role="status">{issue}</p>}
        {!!message && <p className="cs-message" role="status">{message}</p>}
        {validateButton}
        <div className="cs-panel-more">
          {focusedCabin && <CabinDetail cabin={focusedCabin} state={cabinState(focusedCabin, { selected: selectedSet, relatives, occupied, compatible })} owner={owners.get(focusedCabin.id)} readOnly={readOnly} onToggle={() => toggleCabin(focusedCabin.id)} onClose={() => setFocused(null)} />}
          <TogetherBlock contextMode={group ? 'group' : 'single'} readOnly={readOnly} members={context.members ?? []} reservationRef={context.reservationId} required={required}
            linked={linked} hasRelatives={relatives.size > 0} onLink={ref => linkReservation(ref)} onUnlink={() => { setLinked(null); setCandidates([]); setProposal([]); say('Lien retiré.'); }} onPropose={applyProposal} />
        </div>
      </aside>

      <section className={`cs-viewport cs-viewport--${mode}`} aria-label="Navire">
        <div className="cs-sky" aria-hidden="true" />
        <div className="cs-layer cs-layer--3d" aria-hidden={mode !== '3d'}>
          <SceneBoundary onFallback={() => setMode('2d')}><Suspense fallback={<div className="cs-loading" role="status"><div className="cs-spinner" aria-hidden="true" />Préparation du navire…</div>}>
            <Scene deckId={deckId} cabins={catalog} occupied={occupiedList} selected={shown} compatible={compatibleList} view={view} onView={setView} onSelect={toggleCabin}
              dark={false} night exploded={exploded} selectedPoi={null} onSelectPoi={() => undefined} relatives={relativesRecord} highlight={highlightList}
              onSelectDeck={changeDeck} padding={padding} reduceMotion={reduceMotion} />
          </Suspense></SceneBoundary>
        </div>
        <div className="cs-layer cs-layer--2d" aria-hidden={mode !== '2d'}>
          {deck.cabins ? <DeckPlan2D cabins={onDeck} deck={deckId} selected={selectedSet} occupied={occupied} compatible={compatible} relatives={relatives} highlight={highlightSet} owners={owners}
            vertical={!desktop} zoom={desktop ? 2.4 * zoom2d : 1.9 * zoom2d} focusId={focused} onCabin={toggleCabin} />
            : <div className="cs-nocabin"><Icon name="layers" size={36} color="#5A6190" /><p>Pas de cabine sur le pont {deck.id} ({deck.label.toLowerCase()}).</p><button className="cf-btn cf-btn--ghost" onClick={() => changeDeck('5')}>Aller au pont 5</button></div>}
        </div>

        <div className="cs-topbar">
          <div className="cs-toggle" role="group" aria-label="Affichage">
            <span className="cs-toggle-thumb" aria-hidden="true" style={{ transform: mode === '2d' ? 'translateX(100%)' : 'none' }} />
            <button aria-pressed={mode === '3d'} onClick={() => showMode('3d')}>Vue 3D</button>
            <button aria-pressed={mode === '2d'} onClick={() => showMode('2d')}>Plan 2D</button>
          </div>
        </div>
        {(boatError) && <p className="cs-connection" role="status">Disponibilités à actualiser · <button onClick={() => void refreshBoat()}>Réessayer</button></p>}

        <Legend highlight={highlightSet.size > 0} typed={typed} />
        <div className="cs-tools" role="group" aria-label="Commandes du plan">
          {mode === '3d' ? <>
            <button className="cs-tool" aria-label={exploded ? 'Rapprocher les ponts' : 'Écarter les ponts'} aria-pressed={exploded} onClick={() => setExploded(value => !value)}><Icon name="layers" size={20} color="currentColor" /></button>
            <button className="cs-tool" aria-label="Recentrer le navire" onClick={() => setView({ ...defaultCamera })}><Icon name="compass" size={20} color="currentColor" /></button>
            <button className="cs-tool" aria-label="Dézoomer" disabled={view.zoom <= minZoom} onClick={() => setView(previous => ({ ...previous, zoom: Math.max(minZoom, previous.zoom / 1.3) }))}><Icon name="minus" size={20} color="currentColor" /></button>
            <button className="cs-tool" aria-label="Zoomer" disabled={view.zoom >= maxZoom} onClick={() => setView(previous => ({ ...previous, zoom: Math.min(maxZoom, previous.zoom * 1.3) }))}><Icon name="plus" size={20} color="currentColor" /></button>
          </> : <>
            <button className="cs-tool" aria-label="Dézoomer le plan" disabled={zoom2d <= .6} onClick={() => setZoom2d(value => Math.max(.6, value / 1.25))}><Icon name="minus" size={20} color="currentColor" /></button>
            <button className="cs-tool" aria-label="Zoomer le plan" disabled={zoom2d >= 2} onClick={() => setZoom2d(value => Math.min(2, value * 1.25))}><Icon name="plus" size={20} color="currentColor" /></button>
          </>}
        </div>
      </section>

      <nav className="cs-rail" aria-label="Ponts du navire">
        <p className="cs-rail-title">Ponts</p>
        <ol>{[...shipDecks].reverse().map(item => {
          const count = item.cabins ? catalog.filter(cabin => String(cabin.deck) === item.id && selectedSet.has(cabin.id)).length : 0;
          const mark = item.cabins && catalog.some(cabin => String(cabin.deck) === item.id && relatives.has(cabin.id));
          return <li key={item.id}><button className={`${item.id === deckId ? 'is-active' : ''} ${item.cabins ? 'has-cabins' : ''}`} aria-current={item.id === deckId ? 'true' : undefined}
            aria-label={`Pont ${item.id}, ${item.label}${item.cabins ? `, ${linkedDeckFree(item.id)} cabines libres` : ''}${count ? `, ${count} sélectionnée${count > 1 ? 's' : ''}` : ''}`} onClick={() => changeDeck(item.id)}>
            <span className="cs-rail-number">{item.id}</span>
            <span className="cs-rail-label">{item.label}</span>
            {!!count && <span className="cs-rail-badge" aria-hidden="true">{count}</span>}
            {mark && <span className="cs-rail-dot" aria-hidden="true" />}
          </button></li>;
        })}</ol>
      </nav>
    </div>
  </div>;
}

function CabinDetail({ cabin, state, owner, readOnly, onToggle, onClose }: { cabin: (typeof planCabins)[number]; state: ReturnType<typeof cabinState>; owner?: string; readOnly: boolean; onToggle: () => void; onClose: () => void }) {
  const status = { selected: 'Dans votre sélection', group: owner ? `Cabine de ${owner}` : 'Cabine d’un proche', taken: 'Déjà réservée', filtered: 'Pas du type prévu à votre billet', pmr: 'Libre · adaptée PMR', free: 'Libre' }[state];
  return <section className="cs-detail" aria-label={`Cabine ${cabin.id}`}>
    <div className="cs-detail-head"><span className={`cs-swatch cs-swatch--${state}`} aria-hidden="true" /><h2>Cabine {cabin.id}</h2><button className="cs-tool cs-tool--flat" aria-label="Fermer la fiche" onClick={onClose}><Icon name="close" size={18} color="currentColor" /></button></div>
    <p>Pont {cabin.deck} · {cabin.capacity} couchages · {cabin.window ? 'avec hublot' : 'intérieure'}{cabin.accessible ? ' · adaptée PMR' : ''}</p>
    <p className="cs-detail-status">{status}</p>
    {!readOnly && (state === 'selected' || state === 'free' || state === 'pmr') && <button className="cf-btn cf-btn--ghost cf-btn--small" onClick={onToggle}>{state === 'selected' ? 'Retirer' : 'Ajouter à ma sélection'}</button>}
  </section>;
}

function TogetherBlock({ contextMode, readOnly, members, reservationRef, required, linked, hasRelatives, onLink, onUnlink, onPropose }: {
  contextMode: 'single' | 'group'; readOnly: boolean; members: SelectionMember[]; reservationRef: string; required: number;
  linked: NeighbourProposal['linked'] | null; hasRelatives: boolean; onLink: (ref: string) => Promise<unknown>; onUnlink: () => void; onPropose: () => void;
}) {
  const [ref, setRef] = useState('');
  const [busy, setBusy] = useState(false);
  const [issue, setIssue] = useState('');
  if (contextMode === 'group') return <section className="cs-together" aria-labelledby="together-title">
    <h2 id="together-title"><Icon name="people" size={18} color="currentColor" />Voyager ensemble</h2>
    <ul className="cs-members">{members.map(member => <li key={member.ref}>
      <span className="cs-avatar" aria-hidden="true">{member.initials}</span>
      <span className="cs-member"><strong>{member.ref === reservationRef ? 'Vous' : member.holderName}</strong>
        <span>{member.cabinCount ? plural(member.cabinCount, 'cabine') : 'sans cabine'}{member.fixedCabinIds.length ? ` · déjà choisie${member.fixedCabinIds.length > 1 ? 's' : ''} : ${member.fixedCabinIds.join(', ')}` : ''}{member.accessible ? ' · PMR' : ''}</span></span>
      <span className={`cs-role ${member.captain ? 'cs-role--captain' : ''}`}>{member.captain ? 'Capitaine' : 'Invité'}</span>
    </li>)}</ul>
    {!readOnly && <>
      <p className="cs-small">Quota du groupe : <strong>{plural(required, 'cabine')}</strong> à choisir. À la validation, la répartition est automatique : le capitaine d’abord, puis les invités par ordre d’arrivée ; une cabine PMR revient au billet PMR.</p>
      {hasRelatives && <button className="cf-btn cf-btn--ghost cf-btn--small" onClick={onPropose}>Me proposer les cabines voisines</button>}
    </>}
  </section>;
  if (readOnly) return null;
  return <section className="cs-together" aria-labelledby="together-title">
    <h2 id="together-title"><Icon name="people" size={18} color="currentColor" />Voyager ensemble</h2>
    {linked ? <>
      <div className="cs-linked"><span className="cs-avatar" aria-hidden="true">{initialsOf(linked.holderName)}</span><span className="cs-member"><strong>{linked.holderName}</strong><span>{linked.cabinIds.length ? `Cabines ${linked.cabinIds.join(', ')} (en violet)` : 'Pas encore de cabine choisie'}</span></span>
        <button className="cs-tool cs-tool--flat" aria-label="Retirer le lien" onClick={onUnlink}><Icon name="close" size={18} color="currentColor" /></button></div>
      {!!linked.cabinIds.length && required > 0 && <button className="cf-btn cs-propose" onClick={onPropose}><Icon name="people" size={18} color="currentColor" />Me proposer les cabines voisines</button>}
    </> : <>
      <p className="cs-small">Un proche a déjà choisi ses cabines sur cette traversée ? Saisissez la référence de son billet pour dormir à côté.</p>
      <form className="cs-link-form" onSubmit={async event => { event.preventDefault(); if (!ref.trim()) return; setBusy(true); setIssue(''); try { await onLink(ref); setRef(''); } catch (failure) { setIssue(failure instanceof Error ? failure.message : 'Référence introuvable.'); } finally { setBusy(false); } }}>
        <label htmlFor="linked-ref" className="sr-only">Référence du billet de votre proche</label>
        <input id="linked-ref" value={ref} onChange={event => setRef(event.target.value.toUpperCase())} placeholder="Ex. DEMO-JULIE-001" autoComplete="off" maxLength={40} />
        <button className="cf-btn cf-btn--small" type="submit" disabled={busy || !ref.trim()}>{busy ? '…' : 'Lier'}</button>
      </form>
      {!!issue && <p className="cs-note cs-note--warn" role="alert">{issue}</p>}
    </>}
  </section>;
}

function Legend({ highlight, typed }: { highlight: boolean; typed: boolean }) {
  const items: [string, string][] = [['free', 'Libre'], ['selected', 'Votre choix'], ['pmr', 'PMR'], ['taken', 'Réservée'], ['group', 'Vos proches'],
    ...(typed ? [['filtered', 'Autre type'] as [string, string]] : []), ...(highlight ? [['pulse', 'Voisine proposée'] as [string, string]] : [])];
  return <ul className="cs-legend" aria-label="Légende">{items.map(([key, label]) => <li key={key}><span className={`cs-swatch cs-swatch--${key}`} aria-hidden="true" />{label}</li>)}</ul>;
}

// Retour à l'accueil sans empiler un second écran d'accueil.
function goHome() { if (router.canGoBack()) router.back(); else router.replace('/'); }
