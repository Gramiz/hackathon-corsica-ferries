import React, { useEffect, useRef, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import type { CabinSelectionContext, CabinSelectionResult } from '@corsica/shared';
import { api } from '../../lib/api';
import { useBoat } from '../../lib/boat-context';
import { useReservation } from '../../lib/reservation-context';
import CabinSelectionScreen from './CabinSelectionScreen';
import './night-reservation.css';

declare global { interface Window { ReactNativeWebView?: { postMessage: (message: string) => void }; } }
export default function EmbeddedSelection() {
  const params = useLocalSearchParams<{ hostOrigin?: string; reservationId?: string; webview?: string }>();
  const { openSelection } = useReservation();
  const { group } = useBoat();
  const [status, setStatus] = useState('En attente de votre dossier…');
  const [opened, setOpened] = useState(false);
  const [done, setDone] = useState(false);
  const [retry, setRetry] = useState(0);
  const complete = useRef<(result: CabinSelectionResult | null) => void>(() => undefined);
  useEffect(() => {
    let active = true;
    let generation = 0;
    let requestId = '';
    setOpened(false); setDone(false);
    const embedded = window.parent !== window;
    const native = !embedded && params.webview === '1' && !!window.ReactNativeWebView;
    const allowed = new Set([window.location.origin, ...(process.env.EXPO_PUBLIC_HOST_ORIGINS ?? '').split(',').map(value => value.trim()).filter(Boolean)]);
    const hostOrigin = typeof params.hostOrigin === 'string' ? params.hostOrigin : window.location.origin;
    if (!native && (!embedded || !allowed.has(hostOrigin))) { setStatus('Cette page doit être ouverte depuis un hôte autorisé.'); return; }
    function send(type: string, extra: object = {}) {
      const message = { type, version: 1, requestId, ...extra };
      if (native) window.ReactNativeWebView!.postMessage(JSON.stringify(message));
      else window.parent.postMessage(message, hostOrigin);
    }
    async function load(reservationId: string) {
      const version = ++generation;
      setOpened(false); setDone(false); setStatus('Chargement de votre dossier…');
      try {
        const context = await api<CabinSelectionContext>(`/selection/contexts/${encodeURIComponent(reservationId)}`, 'passenger', group);
        if (!active || version !== generation) return;
        openSelection(context); setOpened(true); send('corsica.selection.opened', { reservationId, requiredCabinCount: context.requiredCabinCount });
      } catch (issue) {
        if (!active || version !== generation) return;
        const message = (issue as Error).message;
        setStatus(message); send('corsica.selection.error', { message });
      }
    }
    const receive = (event: MessageEvent) => {
      if (event.source !== window.parent || event.origin !== hostOrigin || !allowed.has(event.origin)) return;
      const data = event.data;
      if (!data || data.type !== 'corsica.selection.open' || data.version !== 1 || typeof data.requestId !== 'string' || data.requestId.length > 80 || !data.requestId || typeof data.reservationId !== 'string' || data.reservationId.length > 80) return;
      requestId = data.requestId; void load(data.reservationId);
    };
    complete.current = result => {
      send(result ? 'corsica.selection.completed' : 'corsica.selection.cancelled', result ? { result } : {});
      setOpened(false); setDone(!!result); setStatus(result ? `Vos numéros ont été renvoyés : ${result.cabinIds.join(', ')}.` : 'Le choix a été annulé. Vous pouvez revenir à votre dossier.');
    };
    window.addEventListener('message', receive);
    send('corsica.selection.ready');
    if (native && typeof params.reservationId === 'string') { requestId = 'webview'; void load(params.reservationId); }
    return () => { active = false; generation++; window.removeEventListener('message', receive); complete.current = () => undefined; };
  }, [params.hostOrigin, params.webview, params.reservationId, group, retry]);
  if (opened) return <CabinSelectionScreen onComplete={result => complete.current(result)} onCancel={() => complete.current(null)} />;
  return <main className="night-empty"><h1>{done ? 'Vos cabines sont choisies.' : 'Votre choix de cabines'}</h1><p role="status">{status}</p><button className="night-primary" onClick={() => setRetry(value => value + 1)}>Recharger le module</button></main>;
}
