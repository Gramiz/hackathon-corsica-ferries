import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, apiUrl, getSession } from './api';
import { useAccount } from './account-context';
import { useReservation } from './reservation-context';
import type { BoatState, Role } from '@corsica/shared';

export function useBoatData(role: Role, group: string, sailingId = 'legacy') {
  const [state, setState] = useState<BoatState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const alive = useRef(true);
  const generation = useRef(0);
  const refresh = useCallback(async () => {
    const version = ++generation.current;
    try {
      const next = await api<BoatState>('/state', role, group, { headers: { 'x-sailing-id': sailingId } });
      if (alive.current && version === generation.current) { setState(next); setError(null); }
      await AsyncStorage.setItem(`boat:${apiUrl}:${role}:${group}:${sailingId}`, JSON.stringify(next));
    } catch (e) {
      if (alive.current && version === generation.current) setError(e instanceof Error ? e.message : 'Connexion indisponible.');
    } finally { if (alive.current) setLoading(false); }
  }, [role, group, sailingId]);
  useEffect(() => {
    alive.current = true; setState(null); setLoading(true); setError(null);
    let active = true;
    let socket: WebSocket | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const connect = async () => {
      if (!active) return;
      try {
        const session = await getSession(role, group);
        if (!active) return;
        socket = new WebSocket(`${apiUrl.replace(/^http/, 'ws')}/events`);
        socket.onopen = () => socket?.send(JSON.stringify({ token: session.token }));
        socket.onmessage = event => {
          try {
            const message = JSON.parse(event.data);
            if (message.type === 'connected') { setConnected(true); void refresh(); }
            if (message.type === 'state.changed') void refresh();
          } catch { /* Un message inconnu ne remplace jamais l’état courant. */ }
        };
        socket.onerror = () => socket?.close();
        socket.onclose = () => { if (active) { setConnected(false); timer = setTimeout(connect, 2500); } };
      } catch { if (active) timer = setTimeout(connect, 2500); }
    };
    void AsyncStorage.getItem(`boat:${apiUrl}:${role}:${group}:${sailingId}`).then(cached => {
      if (cached && active) setState(current => current ?? JSON.parse(cached));
    }).catch(() => undefined);
    void refresh(); void connect();
    const subscription = AppState.addEventListener('change', status => { if (status === 'active') void refresh(); });
    return () => { active = false; alive.current = false; generation.current++; clearTimeout(timer); socket?.close(); subscription.remove(); };
  }, [role, group, sailingId, refresh]);
  const mutate = useCallback(async (path: string, body?: object, method = 'POST') => {
    await api(path, role, group, { method, headers: { 'x-sailing-id': sailingId }, body: body ? JSON.stringify(body) : undefined });
    await refresh();
  }, [role, group, sailingId, refresh]);
  return { state, error, connected, loading, refresh, mutate };
}

type Context = ReturnType<typeof useBoatData> & { group: string; setGroup: (group: string) => void; destination: string | null; setDestination: (id: string | null) => void; stepFree: boolean; setStepFree: (value: boolean) => void };
const BoatContext = createContext<Context | null>(null);
export function BoatProvider({ children }: { children: React.ReactNode }) {
  const [group, setGroup] = useState('CORSICA');
  const { account } = useAccount();
  useEffect(() => { setGroup(account?.groupId ?? 'CORSICA'); }, [account?.id]);
  const [destination, setDestination] = useState<string | null>(null);
  const [stepFree, setStepFree] = useState(true);
  const { activeSailingId } = useReservation();
  const data = useBoatData('passenger', group, activeSailingId);
  return <BoatContext.Provider value={{ ...data, group, setGroup, destination, setDestination, stepFree, setStepFree }}>{children}</BoatContext.Provider>;
}
export function useBoat() { const context = useContext(BoatContext); if (!context) throw new Error('BoatProvider manquant'); return context; }
