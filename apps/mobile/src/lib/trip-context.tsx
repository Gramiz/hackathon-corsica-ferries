import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CabinSelectionContext, ServiceQuantities, ReservationView, TravelGroupView, VehicleParking } from '@corsica/shared';
import { api, ApiError } from './api';

// Voyageur déjà connecté au site de réservation : son dossier courant est mémorisé
// localement. Le sélecteur de démonstration permet d'endosser un autre dossier.
export const defaultReservationRef = 'DEMO-FAMILLE-001';
const storageKey = 'corsica:dossier';
const changeListeners = new Set<() => void>();
/** Appelé par la connexion temps réel quand un choix ou un groupe change côté serveur. */
export function notifyServerChange() { for (const listener of changeListeners) listener(); }

type TripValue = {
  ref: string;
  setRef: (ref: string) => void;
  view: ReservationView | null;
  loading: boolean;
  error: string;
  cached: boolean;
  refresh: () => Promise<void>;
  /** Bandeau de confirmation affiché au retour de l'écran de choix. */
  recorded: boolean;
  markRecorded: () => void;
  dismissRecorded: () => void;
  loadSelection: () => Promise<CabinSelectionContext>;
  saveServices: (quantities: ServiceQuantities, importLocal?: boolean) => Promise<ReservationView>;
  createGroup: () => Promise<TravelGroupView>;
  joinGroup: (code: string) => Promise<TravelGroupView>;
  leaveGroup: () => Promise<void>;
  demoReservations: { ref: string; label: string }[];
  resetDemo: () => Promise<void>;
  /** Place de parking : celle du serveur, ou celle gardée sur le téléphone en attendant le réseau. */
  parking: (VehicleParking & { pending: boolean }) | null;
  saveParking: (spotId: string) => Promise<ParkingResult>;
  clearParking: () => Promise<void>;
  /** Fin de session (après « S'enregistrer ») : le dossier n'est plus chargé ni mémorisé. */
  endSession: () => void;
};
export type ParkingResult = { status: 'saved' } | { status: 'offline' } | { status: 'refused'; message: string };
// Les garages n'ont souvent pas de réseau : la place scannée est d'abord gardée sur le téléphone.
const parkingKey = (ref: string) => `corsica:parking:${ref}`;
const TripContext = createContext<TripValue | null>(null);
const initialRef = () => {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const value = new URLSearchParams(window.location.search).get('dossier');
  return value && /^[A-Z0-9-]{3,40}$/.test(value.toUpperCase()) ? value.toUpperCase() : null;
};

export function TripProvider({ children }: { children: React.ReactNode }) {
  const [ref, setRefState] = useState(() => initialRef() ?? defaultReservationRef);
  const [view, setView] = useState<ReservationView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cached, setCached] = useState(false);
  const [recorded, setRecorded] = useState(false);
  const [demoReservations, setDemoReservations] = useState<{ ref: string; label: string }[]>([]);
  const [localParking, setLocalParking] = useState<(VehicleParking & { pending: boolean }) | null>(null);
  const generation = useRef(0);
  const freshRef = useRef<string | null>(null);
  useEffect(() => {
    if (initialRef()) { void AsyncStorage.setItem(storageKey, ref); return; }
    void AsyncStorage.getItem(storageKey).then(stored => { if (stored) setRefState(stored); }).catch(() => undefined);
  }, []);
  const refresh = useCallback(async () => {
    const version = ++generation.current;
    try {
      const next = await api<ReservationView>(`/reservations/${encodeURIComponent(ref)}`, 'passenger', 'CORSICA');
      if (version === generation.current) {
        freshRef.current = ref;
        setView(next); setError(''); setCached(false);
        if (Platform.OS !== 'web') void AsyncStorage.setItem(`corsica:billet:${ref}`, JSON.stringify(next)).catch(() => undefined);
      }
    } catch (issue) {
      if (version === generation.current) setError(issue instanceof Error ? issue.message : 'Votre billet est momentanément indisponible.');
    } finally { if (version === generation.current) setLoading(false); }
  }, [ref]);
  useEffect(() => {
    let active = true;
    freshRef.current = null;
    setLoading(true); setCached(false); setView(current => current?.reservation.ref === ref ? current : null);
    if (Platform.OS !== 'web') void AsyncStorage.getItem(`corsica:billet:${ref}`).then(raw => {
      if (!active || !raw || freshRef.current === ref) return;
      const saved = JSON.parse(raw) as ReservationView;
      if (saved.reservation.ref !== ref) return;
      setView(current => current ?? saved); setCached(true);
    }).catch(() => undefined);
    void refresh();
    return () => { active = false; };
  }, [refresh, ref]);
  useEffect(() => {
    const listener = () => { void refresh(); };
    changeListeners.add(listener);
    const subscription = AppState.addEventListener('change', status => { if (status === 'active') void refresh(); });
    return () => { changeListeners.delete(listener); subscription.remove(); };
  }, [refresh]);
  useEffect(() => {
    api<{ ref: string; label: string }[]>('/demo/reservations', 'passenger', 'CORSICA').then(setDemoReservations).catch(() => undefined);
  }, []);
  const setRef = useCallback((next: string) => {
    setRecorded(false); setRefState(next);
    void AsyncStorage.setItem(storageKey, next).catch(() => undefined);
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location.search.includes('dossier=')) window.history.replaceState(null, '', window.location.pathname);
  }, []);
  // Place gardée sur le téléphone : relue au changement de dossier, renvoyée au serveur si elle attend.
  useEffect(() => {
    setLocalParking(null);
    void AsyncStorage.getItem(parkingKey(ref)).then(stored => { if (stored) setLocalParking(JSON.parse(stored)); }).catch(() => undefined);
  }, [ref]);
  const storeParking = useCallback((value: (VehicleParking & { pending: boolean }) | null) => {
    setLocalParking(value);
    void (value ? AsyncStorage.setItem(parkingKey(ref), JSON.stringify(value)) : AsyncStorage.removeItem(parkingKey(ref))).catch(() => undefined);
  }, [ref]);
  const pushParking = useCallback(async (spotId: string): Promise<ParkingResult> => {
    try {
      const next = await api<ReservationView>(`/reservations/${encodeURIComponent(ref)}/parking`, 'passenger', 'CORSICA', { method: 'PUT', body: JSON.stringify({ spotId }) });
      setView(next); storeParking(next.parking ? { ...next.parking, pending: false } : null);
      return { status: 'saved' };
    } catch (issue) {
      if (issue instanceof ApiError) return { status: 'refused', message: issue.message };
      return { status: 'offline' };
    }
  }, [ref, storeParking]);
  useEffect(() => {
    if (!localParking?.pending) return;
    const retry = () => { void pushParking(localParking.spotId); };
    retry();
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    window.addEventListener('online', retry);
    const timer = setInterval(retry, 30_000);
    return () => { window.removeEventListener('online', retry); clearInterval(timer); };
  }, [localParking?.pending, localParking?.spotId, pushParking]);
  const send = useCallback(async <T,>(path: string, body: object) => {
    const result = await api<T>(path, 'passenger', 'CORSICA', { method: 'POST', body: JSON.stringify(body) });
    await refresh(); return result;
  }, [refresh]);
  const saveServices = useCallback(async (quantities: ServiceQuantities, importLocal = false) => {
    const requestRef = ref;
    const next = await api<ReservationView>(`/reservations/${encodeURIComponent(requestRef)}/services`, 'passenger', 'CORSICA', { method: 'PUT', body: JSON.stringify({ quantities, importLocal }) });
    // Avoid leaking the previous ticket's services when the dossier changes mid-request.
    setView(current => current?.reservation.ref === requestRef ? next : current);
    if (Platform.OS !== 'web') await AsyncStorage.setItem(`corsica:billet:${requestRef}`, JSON.stringify(next)).catch(() => undefined);
    return next;
  }, [ref]);
  const value: TripValue = {
    ref, setRef, view, loading, error, cached, refresh, recorded, saveServices,
    markRecorded: () => setRecorded(true), dismissRecorded: () => setRecorded(false),
    loadSelection: () => api<CabinSelectionContext>(`/selection/contexts/${encodeURIComponent(ref)}`, 'passenger', 'CORSICA'),
    createGroup: () => send<TravelGroupView>('/groups', { ref }),
    joinGroup: code => send<TravelGroupView>('/groups/join', { code, ref }),
    leaveGroup: async () => { if (view?.group) await send(`/groups/${view.group.id}/leave`, { ref }); },
    demoReservations,
    resetDemo: async () => { setRecorded(false); storeParking(null); await send('/demo/reset', {}); },
    parking: localParking?.pending ? localParking : view?.parking ? { ...view.parking, pending: false } : null,
    saveParking: async spotId => {
      const previous = localParking;
      storeParking({ spotId, savedAt: new Date().toISOString(), pending: true });
      const result = await pushParking(spotId);
      if (result.status === 'refused') storeParking(previous?.pending ? null : previous);
      return result;
    },
    clearParking: async () => {
      storeParking(null);
      const next = await api<ReservationView>(`/reservations/${encodeURIComponent(ref)}/parking`, 'passenger', 'CORSICA', { method: 'DELETE' });
      setView(next);
    },
    endSession: () => {
      generation.current++;
      setRecorded(false); setView(null); setError(''); setLoading(true);
      void AsyncStorage.removeItem(storageKey).catch(() => undefined);
      setRefState(defaultReservationRef);
    },
  };
  return <TripContext.Provider value={value}>{children}</TripContext.Provider>;
}
export function useTrip() { const value = useContext(TripContext); if (!value) throw new Error('TripProvider manquant'); return value; }
