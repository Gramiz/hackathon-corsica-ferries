import React, { Component, Suspense, lazy, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import {
  advance, cabins as planCabins, confirmTransfer, deckLabel, initialTracker,
  formatDuration, nextRouteQr, pointAlong, qrBehind, resolveTarget, routeQrCodes, routeTo, shipDecks, shipPois, turn, warmWalkGraph,
  type GuideRoute, type RouteStep, type ShipDeckId, type TrackerState,
} from '@corsica/shared';
import { useBoat } from '../../lib/boat-context';
import { useTrip } from '../../lib/trip-context';
import { Icon } from '../../components/Icon';
import { SiteHeader } from '../../components/SiteHeader';
import { initialBoatView, maxZoom, minZoom, planTilt, type BoatView } from '../reservation/boat/boat-view';
import type { GuideOverlayData } from '../reservation/boat/GuideOverlay';
import { GuidePlan2D } from './GuidePlan2D';
import { requestMotionAccess, useStepTracking, type SensorSupport, type TrackingMode } from './use-step-tracking';
import '../reservation/cabin-selection.css';
import './guidance.css';

// Page « Me guider » (web) : le passager choisit son départ et sa destination parmi ses cabines
// et les points importants du navire (restaurants, bars, salons, services), puis suit son trajet
// pont par pont en 3D ou en plan 2D. Le suivi des pas (accéléromètre et gyroscope du téléphone)
// fait avancer « Vous êtes ici » le long du trajet.
const Scene = lazy(() => import('../reservation/BoatScene').then(module => ({ default: module.BoatScene })));
class SceneBoundary extends Component<{ children: React.ReactNode; onFallback: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <div className="cs-fallback"><p>Le navire en 3D n’a pas pu être affiché sur cet appareil.</p><button className="cf-btn" onClick={this.props.onFallback}>Afficher le plan 2D</button></div> : this.props.children; }
}
function useMedia(query: string) {
  const [matches, setMatches] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => { const media = window.matchMedia(query); const update = () => setMatches(media.matches); update(); media.addEventListener('change', update); return () => media.removeEventListener('change', update); }, [query]);
  return matches;
}
const deckOfLevel = (level: number) => shipDecks.find(deck => deck.level === level)?.id ?? '5';
const capitalize = (text: string) => text[0]!.toLocaleUpperCase('fr') + text.slice(1);
/** Ponts passagers seulement : les garages ne font pas partie du guidage. */
const passengerDecks = shipDecks.filter(deck => deck.level >= 4);

/** Départ ou destination : une cabine ou un point important du navire. */
type Place = { kind: 'cabin'; id: string } | { kind: 'poi'; id: string };
const placeKey = (place: Place | null) => place ? `${place.kind}:${place.id}` : '';
const parsePlace = (value: string | undefined): Place | null => {
  if (!value) return null;
  const [kind, id] = value.includes(':') ? value.split(':') as [string, string] : ['cabin', value];
  if (kind === 'cabin' && planCabins.some(cabin => cabin.id === id)) return { kind, id };
  if (kind === 'poi' && shipPois.some(poi => poi.id === id)) return { kind, id };
  return null;
};
// Points importants proposés : restaurants, bars, salons et services (pas les sorties d'évacuation,
// qui relèvent des consignes de l'équipage).
const serviceCategories = ['food', 'lounge', 'services', 'pets'];
const strideKey = 'corsica:longueur-pas';
const arrived0 = (tracker: TrackerState) => tracker.status === 'arrived';

export default function GuidanceScreen() {
  const params = useLocalSearchParams<{ depart?: string; vers?: string; cabin?: string; place?: string }>();
  const trip = useTrip();
  const { state } = useBoat();
  const desktop = useMedia('(min-width: 900px)');
  const reduceMotion = useMedia('(prefers-reduced-motion: reduce)');
  const view0 = trip.view;
  const myCabins = view0?.cabins ?? [];

  // ?depart=cabin:4928 | poi:shop, ?vers=… ; ?cabin= et ?place= désignent la destination.
  const [from, setFrom] = useState<Place | null>(() => parsePlace(params.depart));
  const [target, setTarget] = useState<Place | null>(() => parsePlace(params.vers) ?? (params.cabin ? parsePlace(`cabin:${params.cabin}`) : params.place ? parsePlace(`poi:${params.place}`) : null));
  // Sans rien dans l'adresse : départ de la première cabine du billet.
  useEffect(() => { if (!from && !target && myCabins[0]) setFrom({ kind: 'cabin', id: myCabins[0].id }); }, [myCabins[0]?.id]);
  useEffect(() => {
    try {
      const query = new URLSearchParams({ ...(from ? { depart: placeKey(from) } : {}), ...(target ? { vers: placeKey(target) } : {}) }).toString();
      window.history.replaceState(null, '', `${window.location.pathname}${query ? `?${query}` : ''}`);
    } catch { /* URL inchangée */ }
  }, [from, target]);
  const start = useMemo(() => from ? resolveTarget(from) : null, [from]);

  const accessible = !!view0?.reservation.accessible;
  const [stepFree, setStepFree] = useState(accessible);
  useEffect(() => { if (accessible) setStepFree(true); }, [accessible]);
  const blocked = useMemo(() => state?.incidents.filter(incident => incident.active).map(incident => incident.edgeId) ?? [], [state]);

  const end = useMemo(() => target ? resolveTarget(target) : null, [target]);
  const samePlace = !!from && !!target && placeKey(from) === placeKey(target);
  // Trajet à pied calculé dans le plan du navire (murs, cabines, escaliers et ascenseurs réels).
  // Le premier calcul prépare les grilles des ponts : il est lancé après l'affichage de la page.
  const routeQuery = start && target && !samePlace ? `${placeKey(from)}>${placeKey(target)}:${stepFree ? 1 : 0}:${blocked.join(',')}` : '';
  const [computed, setComputed] = useState<{ query: string; route: GuideRoute | null } | null>(null);
  useEffect(() => {
    if (!routeQuery || !start || !target) return;
    const timer = setTimeout(() => setComputed({ query: routeQuery, route: routeTo(start, target, { stepFree, blockedEdges: blocked }) }), 30);
    return () => clearTimeout(timer);
  }, [routeQuery]);
  useEffect(() => { const timer = setTimeout(() => { try { warmWalkGraph(); } catch { /* calcul au premier trajet */ } }, 400); return () => clearTimeout(timer); }, []);
  const computing = !!routeQuery && computed?.query !== routeQuery;
  const route = !computing && computed ? computed.route : null;
  const steps = useMemo<RouteStep[]>(() => route?.steps ?? [], [route]);
  const total = route?.metres ?? 0;
  const [tracker, setTracker] = useState<TrackerState>(() => initialTracker());
  const routeKey = route ? routeQuery : '';
  useEffect(() => { setTracker(initialTracker()); }, [routeKey]);
  const current = steps[tracker.step] ?? null;

  // Pont affiché : celui de l'étape en cours, sauf si le passager en choisit un autre.
  const [deckId, setDeckId] = useState<ShipDeckId>(() => start ? start.deck : '5');
  const level = shipDecks.find(deck => deck.id === deckId)!.level;
  useEffect(() => { if (current) setDeckId(deckOfLevel(current.level)); else if (start) setDeckId(start.deck); else if (end) setDeckId(end.deck); }, [tracker.step, routeKey, start, end]);

  // Suivi des pas.
  const [mode, setMode] = useState<TrackingMode>('off');
  const [support, setSupport] = useState<SensorSupport>('unknown');
  const [stride, setStride] = useState(() => Number(localStorage.getItem(strideKey)) || 0.7);
  const onStep = useCallback(() => setTracker(previous => advance(previous, steps, stride)), [steps, stride]);
  const onTurn = useCallback((degrees: number) => setTracker(previous => turn(previous, steps, degrees)), [steps]);
  const walked = useStepTracking(mode, { onStep, onTurn, onSilent: () => { setMode('off'); setSupport('missing'); } });
  useEffect(() => { if (tracker.status === 'arrived' && mode === 'simulation') setMode('off'); }, [tracker.status, mode]);
  const startSensors = async () => {
    const result = await requestMotionAccess(); setSupport(result);
    if (result === 'available') { setMode('sensors'); say('Suivi des pas activé. Tenez le téléphone devant vous et marchez normalement.'); }
  };

  // Messages.
  const [message, setMessage] = useState('');
  const say = (text: string) => setMessage(text);

  // Repères QR (paliers d'escalier et d'ascenseur) devant lesquels passe le trajet.
  const routeQrs = useMemo(() => routeQrCodes(steps), [steps]);
  const [scanned, setScanned] = useState<ReadonlySet<string>>(() => new Set());
  useEffect(() => { setScanned(new Set()); }, [routeKey]);
  const nextQr = arrived0(tracker) ? null : nextRouteQr(routeQrs, tracker.step, tracker.metres, scanned);
  const qrWhere = !nextQr ? '' : nextQr.step > tracker.step
    ? `après ${steps[tracker.step]?.transfer?.kind === 'lift' ? 'l’ascenseur' : 'l’escalier'}, au ${deckLabel(nextQr.anchor.level)}`
    : (() => { const metres = Math.round(nextQr.metres - tracker.metres); return metres > 1 ? `dans ${metres} m` : 'devant vous'; })();
  // Scan d'un QR (simulé en démonstration) : la position est recalée sur le repère.
  const scanQr = useCallback((id: string) => {
    const qr = routeQrs.find(item => item.anchor.id === id); if (!qr) return;
    const step = steps[qr.step]!;
    const atTransfer = !!step.transfer && qr.metres >= step.metres - 0.5;
    const last = qr.step === steps.length - 1 && qr.metres >= step.metres - 1.5;
    setTracker({ ...initialTracker(qr.step), metres: atTransfer ? step.metres : qr.metres, awaitingTransfer: atTransfer, status: last ? 'arrived' : 'ok' });
    setScanned(previous => new Set([...previous, id]));
    setDeckId(qr.anchor.deck);
    say(`QR scanné : ${qr.anchor.label}. Votre position est recalée.`);
  }, [routeQrs, steps]);

  // Calque de guidage pour le pont affiché.
  const guide = useMemo<GuideOverlayData>(() => {
    const onDeck = steps.filter(step => step.level === level);
    const herePosition = start && (current
      ? (current.level === level ? { ...pointAlong(current, tracker.metres), radius: tracker.status === 'arrived' ? 2 : tracker.uncertainty } : null)
      : (start.level === level ? { x: start.x, y: start.y, radius: 2 } : null));
    return {
      route: onDeck.flatMap(step => step.points),
      here: herePosition,
      target: end && end.level === level ? { x: end.x, y: end.y } : null,
      qrs: routeQrs.filter(qr => qr.anchor.level === level).map(qr => ({ id: qr.anchor.id, x: qr.anchor.x, y: qr.anchor.y,
        state: qr === nextQr ? 'next' as const : (scanned.has(qr.anchor.id) || qrBehind(qr, tracker.step, tracker.metres) || tracker.status === 'arrived') ? 'passed' as const : 'ahead' as const })),
      onScanQr: scanQr,
    };
  }, [steps, level, start, current, tracker.metres, tracker.uncertainty, tracker.status, tracker.step, end, routeQrs, nextQr, scanQr, scanned]);

  // Vue.
  const defaultCamera = useMemo<BoatView>(() => desktop ? { ...initialBoatView, yaw: .52, tilt: .95, zoom: 1.02 } : { ...initialBoatView, yaw: -.95, tilt: .9, zoom: 1.05 }, [desktop]);
  const [view, setView] = useState<BoatView>(defaultCamera);
  useEffect(() => { setView(previous => ({ ...defaultCamera, tilt: previous.tilt > 1.5 ? planTilt : defaultCamera.tilt })); }, [defaultCamera]);
  const [display, setDisplay] = useState<'3d' | '2d'>('2d');
  const [zoom2d, setZoom2d] = useState(1);
  const [sheetOpen, setSheetOpen] = useState(false);
  const sheet = useRef<HTMLElement>(null);
  const [sheetHeight, setSheetHeight] = useState(180);
  useLayoutEffect(() => {
    const node = sheet.current; if (!node || desktop) return;
    const observer = new ResizeObserver(() => setSheetHeight(node.getBoundingClientRect().height));
    observer.observe(node); return () => observer.disconnect();
  }, [desktop]);
  const goHome = () => { if (router.canGoBack()) router.back(); else router.replace('/'); };
  const padding = desktop ? { top: 92, bottom: 76, fitBottom: 76, spanX: 34, spanY: 15 } : { top: 136, bottom: sheetHeight + 56, fitBottom: sheetHeight + 56 };
  const targetCabin = target?.kind === 'cabin' ? target.id : null;
  const nextStep = () => setTracker(previous => tracker.step < steps.length - 1 ? confirmTransfer({ ...previous, awaitingTransfer: true }, steps) : { ...previous, metres: steps[previous.step]?.metres ?? 0, status: 'arrived' });
  const arrived = tracker.status === 'arrived';

  // Départs et destinations proposés : mes cabines et les points importants du navire.
  const services = shipPois.filter(poi => serviceCategories.includes(poi.category));
  const placePicker = (label: string, value: Place | null, onChange: (place: Place) => void, placeholder: string) => {
    const key = placeKey(value);
    return <label className="gd-field">
      <span>{label}</span>
      <select value={key} onChange={event => { const next = parsePlace(event.target.value); if (next) { onChange(next); say(''); } }}>
        {!value && <option value="" disabled>{placeholder}</option>}
        {myCabins.length > 0 && <optgroup label="Mes cabines">{myCabins.map(cabin => <option key={cabin.id} value={`cabin:${cabin.id}`}>Ma cabine {cabin.id} · pont {cabin.deck}</option>)}</optgroup>}
        {value?.kind === 'cabin' && !myCabins.some(cabin => cabin.id === value.id) && <option value={key}>Cabine {value.id}</option>}
        <optgroup label="Points importants du navire">{services.map(poi => <option key={poi.id} value={`poi:${poi.id}`}>{poi.label} · pont {poi.deck}</option>)}</optgroup>
      </select>
    </label>;
  };
  const swap = () => { setFrom(target); setTarget(from); say(''); };
  const pickers = <div className="gd-places">
    {placePicker('Départ', from, setFrom, 'D’où partez-vous ?')}
    <button className="gd-swap" onClick={swap} disabled={!from && !target} aria-label="Inverser le départ et la destination" title="Inverser"><Icon name="swap" size={18} color="currentColor" /></button>
    {placePicker('Destination', target, setTarget, 'Où voulez-vous aller ?')}
    {myCabins.length > 0 && <div className="gd-shortcuts">
      {from?.kind !== 'cabin' && <button className="cf-link" onClick={() => { setFrom({ kind: 'cabin', id: myCabins[0]!.id }); if (target?.kind === 'cabin') setTarget(null); say(''); }}>Partir de ma cabine</button>}
      {target?.kind !== 'cabin' && <button className="cf-link" onClick={() => { setTarget({ kind: 'cabin', id: myCabins[0]!.id }); if (from?.kind === 'cabin') setFrom(null); say(''); }}>Aller à ma cabine</button>}
    </div>}
  </div>;
  const strayed = tracker.status === 'off-route';

  return <div className="cs-page gd-page">
    <SiteHeader current={false} />
    <div className="cs-stage" style={desktop ? undefined : { ["--cs-sheet" as string]: `${sheetHeight}px` } as React.CSSProperties}>
      <aside ref={sheet} className={`cs-panel gd-panel ${sheetOpen ? 'is-open' : ''}`} aria-label="Votre trajet">
        {!desktop && <button className="cs-sheet-handle" aria-expanded={sheetOpen} onClick={() => setSheetOpen(open => !open)}><span aria-hidden="true" />{sheetOpen ? 'Réduire' : 'Étapes, destination et suivi des pas'}</button>}
        <div className="cs-panel-head">
          <button className="cf-link cf-link--quiet cs-back" onClick={goHome}><Icon name="back" size={16} color="currentColor" />Mon billet</button>
          <h1>Me guider</h1>
        </div>

        {pickers}
        {!from && <p className="cs-note">Choisissez votre point de départ : votre cabine ou un point important du navire.</p>}
        {from && !target && <p className="cs-note">Choisissez votre destination.</p>}
        {samePlace && <p className="cs-note cs-note--warn" role="status">Le départ et la destination sont identiques.</p>}
        {computing && <p className="cs-note" role="status"><span className="cs-spinner gd-spinner" aria-hidden="true" />Calcul du trajet dans les couloirs…</p>}
        {start && target && !samePlace && !route && !computing && <p className="cs-note cs-note--warn" role="status">{stepFree ? 'Aucun trajet sans escalier pour ce parcours (pont sans ascenseur ou ascenseur indisponible). Désactivez « Sans escalier ».' : 'Aucun trajet trouvé pour ce parcours.'}</p>}
        {route && <div className="gd-summary" aria-live="polite">
          <strong>{arrived ? 'Vous êtes arrivé' : `${total} m · environ ${formatDuration(route.seconds)}`}</strong>
          <span>{start?.label} → {end?.label}{stepFree ? ' · sans escalier' : ''}</span>
        </div>}
        {blocked.length > 0 && <p className="cs-note cs-note--warn">Un ascenseur est indisponible : le trajet en tient compte.</p>}
        {strayed && <p className="cs-note cs-note--warn" role="alert">Vous semblez vous écarter du trajet. Suivez le tracé ou validez l’étape avec « Je suis arrivé ».</p>}
        {!strayed && tracker.status === 'approximate' && <p className="cs-note" role="status">Position approximative ({Math.round(tracker.sinceFix)} m depuis le départ).</p>}
        {steps.length > 0 && <ol className="gd-steps">{steps.map((step, i) => <li key={i} className={`${i === tracker.step && !arrived ? 'is-current' : ''} ${i < tracker.step || arrived ? 'is-done' : ''}`}>
          <button onClick={() => setDeckId(deckOfLevel(step.level))} aria-label={`Étape ${i + 1} : ${step.title}. ${step.detail} Voir le ${deckLabel(step.level)}.`}>
            <span className="gd-step-index" aria-hidden="true">{i < tracker.step || arrived ? <Icon name="check" size={14} color="currentColor" /> : i + 1}</span>
            <span className="gd-step-text"><strong>{step.title}</strong><span>{step.detail}</span><em>{capitalize(deckLabel(step.level))} · {step.metres} m{step.transfer ? ` · ${step.transfer.kind === 'lift' ? 'ascenseur, attente comprise' : 'escalier'}` : ''} · {formatDuration(step.seconds)}</em></span>
          </button>
        </li>)}</ol>}
        {nextQr && route && <div className="gd-qr-next" aria-live="polite">
          <span className="gd-qr-next-icon" aria-hidden="true"><Icon name="qr" size={22} color="#252B6A" /></span>
          <div><strong>Prochain QR code · {qrWhere}</strong><span>{nextQr.anchor.label}</span></div>
          <button className="cf-btn cf-btn--small cf-btn--ghost" onClick={() => scanQr(nextQr.anchor.id)}>Scanner</button>
        </div>}
        {current && !arrived && <button className="cf-btn gd-next" onClick={nextStep}>
          {current.transfer ? `Je suis arrivé au ${deckLabel(current.transfer.toLevel)}` : 'Je suis arrivé'}<Icon name="check" size={18} color="currentColor" />
        </button>}
        {!!message && <p className="cs-message" role="status">{message}</p>}

        <div className="cs-panel-more gd-more">
          <label className="gd-switch"><input type="checkbox" checked={stepFree} onChange={event => setStepFree(event.target.checked)} />
            <span><strong>Sans escalier</strong>{accessible ? ' · activé pour votre billet PMR' : ' · ascenseurs uniquement'}</span></label>
          {route && <div className="gd-sensors">
            <p className="gd-small"><strong>Suivi des pas</strong> · le téléphone compte vos pas et repère les virages. Les mesures restent sur votre téléphone.</p>
            {mode === 'off'
              ? <div className="gd-sensor-actions">
                <button className="cf-btn cf-btn--ghost" onClick={() => void startSensors()}><Icon name="compass" size={18} color="currentColor" />Activer le suivi des pas</button>
                <button className="cf-link" onClick={() => { setMode('simulation'); say('Simulation : un passager virtuel marche le long du trajet.'); }}>Simuler la marche (démonstration)</button>
              </div>
              : <div className="gd-sensor-actions">
                <span className="gd-small" aria-live="polite">{mode === 'sensors' ? 'Capteurs actifs' : 'Simulation en cours'} · {walked} pas · ±{Math.round(tracker.uncertainty)} m</span>
                <button className="cf-link" onClick={() => setMode('off')}>Arrêter</button>
              </div>}
            {support === 'insecure' && <p className="gd-small gd-warn">Les capteurs ne sont disponibles qu’en HTTPS. Le guidage continue avec « Je suis arrivé ».</p>}
            {support === 'denied' && <p className="gd-small gd-warn">Accès aux capteurs refusé. Le guidage continue avec « Je suis arrivé ».</p>}
            {support === 'missing' && <p className="gd-small gd-warn">Aucun capteur de mouvement sur cet appareil. Essayez la simulation, ou avancez avec « Je suis arrivé ».</p>}
            <label className="gd-field gd-field--inline"><span>Longueur de pas</span>
              <select value={stride} onChange={event => { const value = Number(event.target.value); setStride(value); localStorage.setItem(strideKey, String(value)); }}>
                {[0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85].map(value => <option key={value} value={value}>{value.toLocaleString('fr-FR')} m</option>)}
              </select></label>
          </div>}
        </div>
      </aside>

      <section className={`cs-viewport cs-viewport--${display}`} aria-label="Navire">
        <div className="cs-sky" aria-hidden="true" />
        <div className="cs-layer cs-layer--3d" aria-hidden={display !== '3d'}>
          {display === '3d' && <SceneBoundary onFallback={() => setDisplay('2d')}><Suspense fallback={<div className="cs-loading" role="status"><div className="cs-spinner" aria-hidden="true" />Préparation du navire…</div>}>
            <Scene deckId={deckId} cabins={planCabins} occupied={[]} selected={targetCabin ? [targetCabin] : []} compatible={planCabins.map(cabin => cabin.id)} view={view} onView={setView} onSelect={() => undefined}
              dark={false} night exploded={false} selectedPoi={target?.kind === 'poi' ? target.id : null} onSelectPoi={() => undefined} guide={guide}
              onSelectDeck={setDeckId} padding={padding} reduceMotion={reduceMotion} />
          </Suspense></SceneBoundary>}
        </div>
        <div className="cs-layer cs-layer--2d" aria-hidden={display !== '2d'}>
          <GuidePlan2D deck={deckId} level={level} guide={guide} targetCabin={targetCabin} vertical={!desktop} zoom={desktop ? 2.4 * zoom2d : 1.9 * zoom2d} frame={desktop ? 0 : sheetHeight}
/>
        </div>

        <div className="cs-topbar">
          <div className="cs-toggle" role="group" aria-label="Affichage">
            <span className="cs-toggle-thumb" aria-hidden="true" style={{ transform: display === '2d' ? 'translateX(100%)' : 'none' }} />
            <button aria-pressed={display === '3d'} onClick={() => setDisplay('3d')}>Vue 3D</button>
            <button aria-pressed={display === '2d'} onClick={() => setDisplay('2d')}>Plan 2D</button>
          </div>
        </div>
        <GuideLegend />
        <div className="cs-tools" role="group" aria-label="Commandes du plan">
          {display === '3d' ? <>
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
        <ol>{[...passengerDecks].reverse().map(item => {
          const onRoute = steps.some(step => step.level === item.level);
          return <li key={item.id}><button className={`${item.id === deckId ? 'is-active' : ''} ${onRoute ? 'has-cabins gd-rail-route' : ''}`} aria-current={item.id === deckId ? 'true' : undefined}
            aria-label={`Pont ${item.id}, ${item.label}${onRoute ? ', sur votre trajet' : ''}`} onClick={() => setDeckId(item.id)}>
            <span className="cs-rail-number">{item.id}</span><span className="cs-rail-label">{item.label}</span>
            {onRoute && <span className="gd-rail-dot" aria-hidden="true" />}
          </button></li>;
        })}</ol>
      </nav>
    </div>

  </div>;
}

function GuideLegend() {
  return <ul className="cs-legend gd-legend" aria-label="Légende">
    <li><span className="gd-key gd-key--here" aria-hidden="true" />Départ / vous êtes ici</li>
    <li><span className="gd-key gd-key--route" aria-hidden="true" />Trajet</li>
    <li><span className="gd-key gd-key--target" aria-hidden="true" />Destination</li>
    <li><span className="gd-key gd-key--stairs" aria-hidden="true" />Escalier</li>
    <li><span className="gd-key gd-key--lift" aria-hidden="true" />Ascenseur</li>
    <li><span className="gd-key gd-key--qr" aria-hidden="true" />QR code du trajet</li>
  </ul>;
}
