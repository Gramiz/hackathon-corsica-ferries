import React, { Component, Suspense, lazy, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import {
  advance, anchors, cabins as planCabins, confirmTransfer, deckLabel, findAnchor, findParkingSpot, initialTracker, parkingSpots,
  anchorEndpoint, formatDuration, pointAlong, resolveTarget, routeTo, shipDecks, shipPois, spotEndpoint, turn, warmWalkGraph,
  type Anchor, type GuideRoute, type GuideTarget, type ParkingSpot, type RouteStep, type ScanResult, type ShipDeckId, type TrackerState,
} from '@corsica/shared';
import { useBoat } from '../../lib/boat-context';
import { useTrip } from '../../lib/trip-context';
import { Icon } from '../../components/Icon';
import { SiteHeader } from '../../components/SiteHeader';
import { QrScannerDialog } from '../../components/QrScannerDialog';
import { initialBoatView, maxZoom, minZoom, planTilt, type BoatView } from '../reservation/boat/boat-view';
import type { GuideOverlayData } from '../reservation/boat/GuideOverlay';
import { GuidePlan2D } from './GuidePlan2D';
import { requestMotionAccess, useStepTracking, type SensorSupport, type TrackingMode } from './use-step-tracking';
import '../reservation/cabin-selection.css';
import './guidance.css';

// Page « Me guider » (web) : le passager se situe en scannant un QR code fixe du navire
// (palier d'escalier ou d'ascenseur, place de parking), puis suit son trajet pont par pont en
// 3D ou en plan 2D. Il peut rescanner à tout moment ; entre deux scans, le suivi des pas
// (accéléromètre et gyroscope du téléphone) fait avancer « Vous êtes ici » le long du trajet.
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

/** Point de départ : un repère QR, ou la place de parking où l'on se trouve. */
type Here = { kind: 'anchor'; anchor: Anchor } | { kind: 'spot'; spot: ParkingSpot };
const hereEndpoint = (here: Here) => here.kind === 'anchor' ? anchorEndpoint(here.anchor) : spotEndpoint(here.spot);
const hereLabel = (here: Here) => here.kind === 'anchor' ? here.anchor.label : `Garage ${here.spot.deck} · place ${here.spot.id}`;
const hereLevel = (here: Here) => here.kind === 'anchor' ? here.anchor.level : here.spot.level;
const herePoint = (here: Here) => here.kind === 'anchor' ? { x: here.anchor.x, y: here.anchor.y } : { x: here.spot.x + here.spot.width / 2, y: here.spot.y + here.spot.height / 2 };
const hereCode = (here: Here) => here.kind === 'anchor' ? here.anchor.id : here.spot.id;

// Historique des derniers repères scannés, gardé sur le téléphone.
const historyKey = 'corsica:reperes';
type HistoryItem = { code: string; label: string; at: string };
const readHistory = (): HistoryItem[] => { try { return JSON.parse(localStorage.getItem(historyKey) ?? '[]') as HistoryItem[]; } catch { return []; } };
const strideKey = 'corsica:longueur-pas';

const placeOf = (code: string | undefined): Here | null => {
  if (!code) return null;
  const anchor = findAnchor(code); if (anchor) return { kind: 'anchor', anchor };
  const spot = findParkingSpot(code); return spot ? { kind: 'spot', spot } : null;
};
// Les sorties d'évacuation ne font pas partie du guidage (consignes de l'équipage).
const serviceCategories = ['food', 'lounge', 'services', 'pets'];

export default function GuidanceScreen() {
  const params = useLocalSearchParams<{ depart?: string; from?: string; cabin?: string; place?: string; vers?: string }>();
  const trip = useTrip();
  const { state } = useBoat();
  const desktop = useMedia('(min-width: 900px)');
  const reduceMotion = useMedia('(prefers-reduced-motion: reduce)');
  const view0 = trip.view;
  const myCabins = view0?.cabins ?? [];
  const vehicle = view0?.reservation.vehicle ?? null;
  const parking = trip.parking;

  // Départ : ?depart=R-5-AV (QR code d'un palier) ou ?depart=3-B-12 (place). ?from= reste accepté.
  const [here, setHere] = useState<Here | null>(() => {
    return placeOf(params.depart);
  });
  const [target, setTarget] = useState<GuideTarget | null>(() => params.cabin ? { kind: 'cabin', id: params.cabin } : params.place ? { kind: 'poi', id: params.place } : null);
  // Lien « me guider jusqu'à mon véhicule » : la place est connue une fois le billet chargé.
  useEffect(() => { if (params.vers === 'vehicule' && parking && !target) setTarget({ kind: 'spot', id: parking.spotId }); }, [params.vers, parking?.spotId]);
  // Sans destination : la première cabine du billet.
  useEffect(() => { if (!target && !params.vers && !params.place && myCabins[0]) setTarget({ kind: 'cabin', id: myCabins[0].id }); }, [myCabins[0]?.id]);

  const accessible = !!view0?.reservation.accessible;
  const [stepFree, setStepFree] = useState(accessible);
  useEffect(() => { if (accessible) setStepFree(true); }, [accessible]);
  const blocked = useMemo(() => state?.incidents.filter(incident => incident.active).map(incident => incident.edgeId) ?? [], [state]);

  const end = useMemo(() => target ? resolveTarget(target) : null, [target]);
  // Trajet à pied calculé dans le plan du navire (murs, cabines, escaliers et ascenseurs réels).
  // Le premier calcul prépare les grilles des ponts : il est lancé après l'affichage de la page.
  const routeQuery = here && target ? `${hereCode(here)}>${target.kind}:${target.id}:${stepFree ? 1 : 0}:${blocked.join(',')}` : '';
  const [computed, setComputed] = useState<{ query: string; route: GuideRoute | null } | null>(null);
  useEffect(() => {
    if (!routeQuery || !here || !target) return;
    const timer = setTimeout(() => setComputed({ query: routeQuery, route: routeTo(hereEndpoint(here), target, { stepFree, blockedEdges: blocked }) }), 30);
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
  const [deckId, setDeckId] = useState<ShipDeckId>(() => here ? deckOfLevel(hereLevel(here)) : '5');
  const level = shipDecks.find(deck => deck.id === deckId)!.level;
  useEffect(() => { if (current) setDeckId(deckOfLevel(current.level)); else if (here) setDeckId(deckOfLevel(hereLevel(here))); else if (end) setDeckId(deckOfLevel(end.level)); }, [tracker.step, routeKey, here, end]);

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

  // Messages et scan.
  const [message, setMessage] = useState('');
  const say = (text: string) => setMessage(text);
  const [scanning, setScanning] = useState(false);
  const [pendingSpot, setPendingSpot] = useState<ParkingSpot | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>(readHistory);
  const remember = (place: Here) => {
    const next = [{ code: hereCode(place), label: hereLabel(place), at: new Date().toISOString() }, ...history.filter(item => item.code !== hereCode(place))].slice(0, 5);
    setHistory(next); try { localStorage.setItem(historyKey, JSON.stringify(next)); } catch { /* stockage plein : sans historique */ }
  };
  /** Nouveau point de départ (scan, choix sur le plan, historique) : la position est exacte, le trajet recalculé. */
  const place = (next: Here, source: 'scan' | 'plan' | 'history') => {
    // Le repère est-il sur le tracé prévu (à moins de 2 m) ?
    const p = hereEndpoint(next);
    const onRoute = route ? steps.findIndex(step => step.level === p.level && step.points.some((a, i) => {
      const b = step.points[i + 1]; if (!b) return false;
      const t = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / (((b.x - a.x) ** 2 + (b.y - a.y) ** 2) || 1)));
      return Math.hypot(a.x + (b.x - a.x) * t - p.x, a.y + (b.y - a.y) * t - p.y) < 13;
    })) : -1;
    setHere(next); setTracker(initialTracker()); remember(next);
    setDeckId(deckOfLevel(hereLevel(next)));
    try { window.history.replaceState(null, '', `${window.location.pathname}?${new URLSearchParams({ depart: hereCode(next), ...(target?.kind === 'cabin' ? { cabin: target.id } : target?.kind === 'poi' ? { place: target.id } : target?.kind === 'spot' ? { vers: 'vehicule' } : {}) })}`); } catch { /* URL inchangée */ }
    if (onRoute >= 0 && hereCode(next) !== (here ? hereCode(here) : '')) {
      say(`Vous êtes sur le bon chemin, étape ${onRoute + 1}/${steps.length}. Position recalée : ${hereLabel(next).toLocaleLowerCase('fr')}.`);
    } else say(source === 'scan' ? `Position enregistrée : ${hereLabel(next)}.${route ? ' Trajet recalculé depuis ce repère.' : ''}` : `Départ : ${hereLabel(next)}.`);
  };
  const onScan = (result: ScanResult) => {
    setScanning(false);
    if (result.kind === 'anchor') place({ kind: 'anchor', anchor: result.anchor }, 'scan');
    if (result.kind === 'spot') setPendingSpot(result.spot);
  };
  const saveSpot = async (spot: ParkingSpot) => {
    setPendingSpot(null);
    const result = await trip.saveParking(spot.id);
    if (result.status === 'refused') { say(result.message); return; }
    say(result.status === 'offline' ? `Place ${spot.id} gardée sur votre téléphone. Elle sera envoyée dès que le réseau revient.` : `Place ${spot.id} enregistrée pour votre véhicule.`);
    setHere({ kind: 'spot', spot }); setDeckId(deckOfLevel(spot.level)); remember({ kind: 'spot', spot });
  };

  // Calque de guidage pour le pont affiché.
  const groupSpots = useMemo(() => new Set((view0?.group?.members ?? []).filter(member => member.ref !== view0?.reservation.ref && member.parkingSpotId).map(member => member.parkingSpotId!)), [view0]);
  const guide = useMemo<GuideOverlayData>(() => {
    const onDeck = steps.filter(step => step.level === level);
    const herePosition = here && (current
      ? (current.level === level ? { ...pointAlong(current, tracker.metres), radius: tracker.status === 'arrived' ? 2 : tracker.uncertainty } : null)
      : (hereLevel(here) === level ? { ...herePoint(here), radius: 2 } : null));
    return {
      route: onDeck.flatMap(step => step.points),
      here: herePosition,
      target: end && end.level === level ? { x: end.x, y: end.y } : null,
      spots: level < 4 ? parkingSpots.filter(spot => spot.level === level).map(spot => ({
        id: spot.id, x: spot.x, y: spot.y, width: spot.width, height: spot.height,
        state: spot.id === parking?.spotId ? 'mine' as const : groupSpots.has(spot.id) ? 'group' as const : 'free' as const,
      })) : undefined,
    };
  }, [steps, level, here, current, tracker.metres, tracker.uncertainty, tracker.status, end, parking?.spotId, groupSpots]);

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

  // Destinations proposées.
  const destinationValue = target ? `${target.kind}:${target.id}` : '';
  const services = shipPois.filter(poi => serviceCategories.includes(poi.category));
  const chooseDestination = (value: string) => {
    const [kind, id] = value.split(':') as [GuideTarget['kind'], string];
    if (id) { setTarget({ kind, id }); say(''); }
  };
  const destinationPicker = <label className="gd-field">
    <span>Destination</span>
    <select value={destinationValue} onChange={event => chooseDestination(event.target.value)}>
      {!target && <option value="" disabled>Où voulez-vous aller ?</option>}
      {myCabins.length > 0 && <optgroup label="Mes cabines">{myCabins.map(cabin => <option key={cabin.id} value={`cabin:${cabin.id}`}>Ma cabine {cabin.id} · pont {cabin.deck}</option>)}</optgroup>}
      {parking && <optgroup label="Mon véhicule"><option value={`spot:${parking.spotId}`}>Mon véhicule · place {parking.spotId}</option></optgroup>}
      {target?.kind === 'cabin' && !myCabins.some(cabin => cabin.id === target.id) && <option value={destinationValue}>Cabine {target.id}</option>}
      <optgroup label="Services à bord">{services.map(poi => <option key={poi.id} value={`poi:${poi.id}`}>{poi.label} · pont {poi.deck}</option>)}</optgroup>
    </select>
  </label>;

  const scanButton = <button className="cf-btn gd-scan" data-role="panel-scan" onClick={() => setScanning(true)}><Icon name="qr" size={20} color="currentColor" />{here ? 'Rescanner un QR code' : 'Scanner un QR code'}</button>;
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

        {!here ? <div className="gd-start">
          <p className="gd-lead"><strong>Où êtes-vous ?</strong> Scannez le QR code le plus proche : il y en a un à chaque palier d’escalier et d’ascenseur, et sur chaque place de parking.</p>
          {scanButton}
          <p className="gd-small">Pas de QR code en vue ? Touchez un repère <span className="gd-qr-chip" aria-hidden="true" /> sur le plan pour indiquer où vous êtes.</p>
          {history.length > 0 && <div className="gd-history"><p className="gd-small"><strong>Derniers repères</strong></p>
            <ul>{history.slice(0, 3).map(item => <li key={item.code}><button className="cf-link" onClick={() => { const next = placeOf(item.code); if (next) place(next, 'history'); }}>{item.label}</button></li>)}</ul></div>}
          {destinationPicker}
        </div> : <>
          <div className="gd-here-card">
            <span className="gd-here-pin" aria-hidden="true" />
            <div><span className="gd-small">Vous êtes ici{tracker.sinceFix > 0 ? ' (estimé)' : ''}</span><strong>{hereLabel(here)}</strong></div>
          </div>
          {destinationPicker}
          {computing && <p className="cs-note" role="status"><span className="cs-spinner gd-spinner" aria-hidden="true" />Calcul du trajet dans les couloirs…</p>}
          {target && !route && !computing && <p className="cs-note cs-note--warn" role="status">{stepFree ? 'Aucun trajet sans escalier depuis ce repère (pont sans ascenseur ou ascenseur indisponible). Désactivez « Sans escalier » ou scannez un autre repère.' : 'Aucun trajet trouvé depuis ce repère.'}</p>}
          {route && <div className="gd-summary" aria-live="polite">
            <strong>{arrived ? 'Vous êtes arrivé' : `${total} m · environ ${formatDuration(route.seconds)}`}</strong>
            <span>{end?.label}{stepFree ? ' · sans escalier' : ''}</span>
          </div>}
          {blocked.length > 0 && <p className="cs-note cs-note--warn">Un ascenseur est indisponible : le trajet en tient compte.</p>}
          {strayed && <p className="cs-note cs-note--warn" role="alert">Vous semblez vous écarter du trajet. Scannez le QR code le plus proche pour vous recaler.</p>}
          {!strayed && tracker.status === 'approximate' && <p className="cs-note" role="status">Position approximative ({Math.round(tracker.sinceFix)} m depuis le dernier repère). Un scan la rend exacte.</p>}
          {steps.length > 0 && <ol className="gd-steps">{steps.map((step, i) => <li key={i} className={`${i === tracker.step && !arrived ? 'is-current' : ''} ${i < tracker.step || arrived ? 'is-done' : ''}`}>
            <button onClick={() => setDeckId(deckOfLevel(step.level))} aria-label={`Étape ${i + 1} : ${step.title}. ${step.detail} Voir le ${deckLabel(step.level)}.`}>
              <span className="gd-step-index" aria-hidden="true">{i < tracker.step || arrived ? <Icon name="check" size={14} color="currentColor" /> : i + 1}</span>
              <span className="gd-step-text"><strong>{step.title}</strong><span>{step.detail}</span><em>{capitalize(deckLabel(step.level))} · {step.metres} m{step.transfer ? ` · ${step.transfer.kind === 'lift' ? 'ascenseur, attente comprise' : 'escalier'}` : ''} · {formatDuration(step.seconds)}</em></span>
            </button>
          </li>)}</ol>}
          {current && !arrived && <button className="cf-btn gd-next" onClick={nextStep}>
            {current.transfer ? `Je suis arrivé au ${deckLabel(current.transfer.toLevel)}` : 'Je suis arrivé'}<Icon name="check" size={18} color="currentColor" />
          </button>}
          {scanButton}
        </>}
        {!!message && <p className="cs-message" role="status">{message}</p>}

        <div className="cs-panel-more gd-more">
          <label className="gd-switch"><input type="checkbox" checked={stepFree} onChange={event => setStepFree(event.target.checked)} />
            <span><strong>Sans escalier</strong>{accessible ? ' · activé pour votre billet PMR' : ' · ascenseurs uniquement'}</span></label>
          {here && route && <div className="gd-sensors">
            <p className="gd-small"><strong>Suivi des pas</strong> · entre deux QR codes, le téléphone compte vos pas et repère les virages. Les mesures restent sur votre téléphone.</p>
            {mode === 'off'
              ? <div className="gd-sensor-actions">
                <button className="cf-btn cf-btn--ghost" onClick={() => void startSensors()}><Icon name="compass" size={18} color="currentColor" />Activer le suivi des pas</button>
                <button className="cf-link" onClick={() => { setMode('simulation'); say('Simulation : un passager virtuel marche le long du trajet.'); }}>Simuler la marche (démonstration)</button>
              </div>
              : <div className="gd-sensor-actions">
                <span className="gd-small" aria-live="polite">{mode === 'sensors' ? 'Capteurs actifs' : 'Simulation en cours'} · {walked} pas · ±{Math.round(tracker.uncertainty)} m</span>
                <button className="cf-link" onClick={() => setMode('off')}>Arrêter</button>
              </div>}
            {support === 'insecure' && <p className="gd-small gd-warn">Les capteurs ne sont disponibles qu’en HTTPS. Le guidage continue avec les scans et « Je suis arrivé ».</p>}
            {support === 'denied' && <p className="gd-small gd-warn">Accès aux capteurs refusé. Le guidage continue avec les scans et « Je suis arrivé ».</p>}
            {support === 'missing' && <p className="gd-small gd-warn">Aucun capteur de mouvement sur cet appareil. Essayez la simulation, ou avancez avec « Je suis arrivé ».</p>}
            <label className="gd-field gd-field--inline"><span>Longueur de pas</span>
              <select value={stride} onChange={event => { const value = Number(event.target.value); setStride(value); localStorage.setItem(strideKey, String(value)); }}>
                {[0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85].map(value => <option key={value} value={value}>{value.toLocaleString('fr-FR')} m</option>)}
              </select></label>
          </div>}
          {here && history.length > 1 && <div className="gd-history"><p className="gd-small"><strong>Derniers repères</strong></p>
            <ul>{history.slice(0, 4).map(item => <li key={item.code}><button className="cf-link" onClick={() => { const next = placeOf(item.code); if (next) place(next, 'history'); }}>{item.label}</button></li>)}</ul></div>}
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
            onAnchor={id => { const anchor = findAnchor(id); if (anchor) place({ kind: 'anchor', anchor }, 'plan'); }} />
        </div>

        <div className="cs-topbar">
          <div className="cs-toggle" role="group" aria-label="Affichage">
            <span className="cs-toggle-thumb" aria-hidden="true" style={{ transform: display === '2d' ? 'translateX(100%)' : 'none' }} />
            <button aria-pressed={display === '3d'} onClick={() => setDisplay('3d')}>Vue 3D</button>
            <button aria-pressed={display === '2d'} onClick={() => setDisplay('2d')}>Plan 2D</button>
          </div>
          <button className="gd-fab" onClick={() => setScanning(true)} aria-label="Scanner un QR code pour me situer"><Icon name="qr" size={20} color="currentColor" /><span>Scanner</span></button>
        </div>
        <GuideLegend garage={level < 4} />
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
        <ol>{[...shipDecks].reverse().map(item => {
          const onRoute = steps.some(step => step.level === item.level);
          return <li key={item.id}><button className={`${item.id === deckId ? 'is-active' : ''} ${onRoute ? 'has-cabins gd-rail-route' : ''}`} aria-current={item.id === deckId ? 'true' : undefined}
            aria-label={`${item.level < 4 ? `Garage ${item.id}` : `Pont ${item.id}`}, ${item.label}${onRoute ? ', sur votre trajet' : ''}`} onClick={() => setDeckId(item.id)}>
            <span className="cs-rail-number">{item.id}</span><span className="cs-rail-label">{item.label}</span>
            {onRoute && <span className="gd-rail-dot" aria-hidden="true" />}
          </button></li>;
        })}</ol>
      </nav>
    </div>

    {scanning && <QrScannerDialog title={here ? 'Rescanner un QR code' : 'Où êtes-vous ?'} hint="Visez le QR code d’un palier d’escalier ou d’ascenseur pour vous situer, ou celui de votre place de parking pour l’enregistrer."
      onResult={onScan} onClose={() => setScanning(false)} />}
    {pendingSpot && <div className="qr-backdrop" onClick={event => { if (event.target === event.currentTarget) setPendingSpot(null); }}>
      <div className="qr-dialog" role="dialog" aria-modal="true" aria-labelledby="spot-title">
        <h2 id="spot-title">Place {pendingSpot.id}</h2>
        <p className="qr-hint">Garage {pendingSpot.deck} · file {pendingSpot.lane} · place {pendingSpot.number}</p>
        <div className="gd-dialog-actions">
          {vehicle ? <button className="cf-btn" onClick={() => void saveSpot(pendingSpot)}><Icon name="car" size={18} color="currentColor" />Enregistrer pour {vehicle.label.split(' · ').at(-1)}</button>
            : <p className="gd-small">Votre billet ne comprend pas de véhicule.</p>}
          <button className="cf-btn cf-btn--ghost" onClick={() => { place({ kind: 'spot', spot: pendingSpot }, 'scan'); setPendingSpot(null); }}>Seulement me situer ici</button>
          <button className="cf-link" onClick={() => setPendingSpot(null)}>Annuler</button>
        </div>
      </div>
    </div>}
  </div>;
}

function GuideLegend({ garage }: { garage: boolean }) {
  return <ul className="cs-legend gd-legend" aria-label="Légende">
    <li><span className="gd-key gd-key--here" aria-hidden="true" />Vous êtes ici</li>
    <li><span className="gd-key gd-key--route" aria-hidden="true" />Trajet</li>
    <li><span className="gd-key gd-key--target" aria-hidden="true" />Destination</li>
    <li><span className="gd-key gd-key--anchor" aria-hidden="true" />Repère QR</li>
    <li><span className="gd-key gd-key--stairs" aria-hidden="true" />Escalier</li>
    <li><span className="gd-key gd-key--lift" aria-hidden="true" />Ascenseur</li>
    {garage && <><li><span className="gd-key gd-key--mine" aria-hidden="true" />Mon véhicule</li><li><span className="gd-key gd-key--group" aria-hidden="true" />Groupe</li></>}
  </ul>;
}
