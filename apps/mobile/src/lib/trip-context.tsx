import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CabinSelectionContext, ReservationView, TravelGroupView } from '@corsica/shared';
import { api } from './api';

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
  refresh: () => Promise<void>;
  /** Bandeau de confirmation affiché au retour de l'écran de choix. */
  recorded: boolean;
  markRecorded: () => void;
  dismissRecorded: () => void;
  loadSelection: () => Promise<CabinSelectionContext>;
  createGroup: () => Promise<TravelGroupView>;
  joinGroup: (code: string) => Promise<TravelGroupView>;
  leaveGroup: () => Promise<void>;
  demoReservations: { ref: string; label: string }[];
  resetDemo: () => Promise<void>;
};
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
  const [recorded, setRecorded] = useState(false);
  const [demoReservations, setDemoReservations] = useState<{ ref: string; label: string }[]>([]);
  const generation = useRef(0);
  useEffect(() => {
    if (initialRef()) { void AsyncStorage.setItem(storageKey, ref); return; }
    void AsyncStorage.getItem(storageKey).then(stored => { if (stored) setRefState(stored); }).catch(() => undefined);
  }, []);
  const refresh = useCallback(async () => {
    const version = ++generation.current;
    try {
      const next = await api<ReservationView>(`/reservations/${encodeURIComponent(ref)}`, 'passenger', 'CORSICA');
      if (version === generation.current) { setView(next); setError(''); }
    } catch (issue) {
      if (version === generation.current) setError(issue instanceof Error ? issue.message : 'Votre billet est momentanément indisponible.');
    } finally { if (version === generation.current) setLoading(false); }
  }, [ref]);
  useEffect(() => { setLoading(true); setView(current => current?.reservation.ref === ref ? current : null); void refresh(); }, [refresh, ref]);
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
  const send = useCallback(async <T,>(path: string, body: object) => {
    const result = await api<T>(path, 'passenger', 'CORSICA', { method: 'POST', body: JSON.stringify(body) });
    await refresh(); return result;
  }, [refresh]);
  const value: TripValue = {
    ref, setRef, view, loading, error, refresh, recorded,
    markRecorded: () => setRecorded(true), dismissRecorded: () => setRecorded(false),
    loadSelection: () => api<CabinSelectionContext>(`/selection/contexts/${encodeURIComponent(ref)}`, 'passenger', 'CORSICA'),
    createGroup: () => send<TravelGroupView>('/groups', { ref }),
    joinGroup: code => send<TravelGroupView>('/groups/join', { code, ref }),
    leaveGroup: async () => { if (view?.group) await send(`/groups/${view.group.id}/leave`, { ref }); },
    demoReservations,
    resetDemo: async () => { setRecorded(false); await send('/demo/reset', {}); },
  };
  return <TripContext.Provider value={value}>{children}</TripContext.Provider>;
}
export function useTrip() { const value = useContext(TripContext); if (!value) throw new Error('TripProvider manquant'); return value; }
