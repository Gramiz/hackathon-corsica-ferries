import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { anchorEndpoint, confirmTransfer, initialTracker, resolveTarget, routeTo, shipDecks, spotEndpoint, type GuideEndpoint, type GuideRoute, type GuideTarget, type ScanResult, type ShipDeckId } from '@corsica/shared';
import { useBoat } from './boat-context';
import { useTrip } from './trip-context';

/** One itinerary survives tab changes. A declared position is never inferred from the ticket. */
function useMapState() {
  const { state } = useBoat();
  const { view, ref } = useTrip();
  const [from, setFrom] = useState<GuideEndpoint | null>(null);
  const [target, setTarget] = useState<GuideTarget | null>(null);
  const [deck, setDeck] = useState<ShipDeckId>('7');
  const [display, setDisplay] = useState<'3d' | '2d'>('3d');
  const [navigation, setNavigation] = useState<'hidden' | 'compact' | 'expanded'>('hidden');
  const [sceneStatus, setSceneStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [stepFree, setStepFree] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(true);
  const [tracker, setTracker] = useState(initialTracker);
  const [result, setResult] = useState<{ key: string; route: GuideRoute | null } | null>(null);
  const [routeError, setRouteError] = useState('');
  const previousRef = useRef(ref);
  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(value => { if (active) setReduceMotion(value); });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => { active = false; subscription.remove(); };
  }, []);
  useEffect(() => {
    if (previousRef.current === ref) return;
    previousRef.current = ref; setFrom(null); setTarget(null); setTracker(initialTracker()); setStepFree(false); setNavigation('hidden');
  }, [ref]);
  useEffect(() => { if (view?.reservation.accessible) setStepFree(true); }, [view?.reservation.accessible]);
  const blocked = useMemo(() => state?.incidents.filter(i => i.active).map(i => i.edgeId) ?? [], [state?.incidents]);
  const end = useMemo(() => target ? resolveTarget(target) : null, [target]);
  const samePlace = !!from && !!end && from.deck === end.deck && Math.hypot(from.x - end.x, from.y - end.y) < .1;
  const key = from && target && !samePlace ? JSON.stringify([from.deck, from.x, from.y, target, stepFree, blocked]) : '';
  useEffect(() => {
    setTracker(initialTracker()); setRouteError('');
    if (!key || !from || !target) return;
    // Compute after the view commits; native timers may be suspended during a sheet transition.
    try { setResult({ key, route: routeTo(from, target, { stepFree, blockedEdges: blocked }) }); }
    catch { setResult({ key, route: null }); setRouteError('Le trajet n’a pas pu être calculé. Choisissez un autre départ.'); }
  }, [key]);
  const route = key && result?.key === key ? result.route : null;
  const computing = !!key && result?.key !== key;
  const current = route?.steps[tracker.step] ?? null;
  useEffect(() => {
    if (current) setDeck(shipDecks.find(d => d.level === current.level)?.id ?? '7');
  }, [current?.level, tracker.step, key]);
  const chooseFrom = useCallback((value: GuideEndpoint) => { setFrom(value); setDeck(value.deck); }, []);
  // Selecting a destination prepares navigation; only the declared position or
  // the current route step changes the displayed deck.
  const chooseTarget = useCallback((value: GuideTarget) => { setTarget(value); setNavigation('expanded'); }, []);
  const scan = useCallback((value: ScanResult) => {
    if (value.kind === 'unknown') return false;
    chooseFrom(value.kind === 'anchor' ? anchorEndpoint(value.anchor) : spotEndpoint(value.spot));
    return true;
  }, [chooseFrom]);
  const nextStep = () => {
    if (!route) return;
    setTracker(previous => previous.step < route.steps.length - 1
      ? confirmTransfer({ ...previous, awaitingTransfer: true }, route.steps)
      : { ...previous, metres: route.steps[previous.step]?.metres ?? 0, status: 'arrived' });
  };
  const failScene = useCallback(() => { setSceneStatus('failed'); setDisplay('2d'); }, []);
  const readyScene = useCallback(() => setSceneStatus('ready'), []);
  return { from, target, end, chooseFrom, chooseTarget, scan, deck, setDeck, display, setDisplay, navigation, setNavigation, sceneStatus, failScene, readyScene,
    stepFree, setStepFree, reduceMotion, route, computing, routeError, samePlace, tracker, current, nextStep,
    blocked, clearRoute: () => { setTarget(null); setTracker(initialTracker()); setNavigation('expanded'); } };
}
type MapState = ReturnType<typeof useMapState>;
const Context = createContext<MapState | null>(null);
export function NativeMapProvider({ children }: { children: React.ReactNode }) { return <Context.Provider value={useMapState()}>{children}</Context.Provider>; }
export function useNativeMap() { const value = useContext(Context); if (!value) throw new Error('NativeMapProvider manquant'); return value; }
