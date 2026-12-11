import { useCallback, useEffect, useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Sailing } from '@corsica/shared';
import { fetchMarineForecast, type MarineForecast } from './marine-weather';

export interface WeatherState { forecast: MarineForecast | null; fetchedAt: number | null; loading: boolean; failed: boolean }
const empty: WeatherState = { forecast: null, fetchedAt: null, loading: true, failed: false };
const freshFor = 30 * 60_000;
// Un seul état par traversée, partagé entre le bouton de la carte et le volet.
const states = new Map<string, WeatherState>();
const listeners = new Set<() => void>();
const busy = new Set<string>();
const keyOf = (sailing: Sailing) => `corsica:meteo:${sailing.id}:${sailing.date}`;

function update(key: string, change: Partial<WeatherState>) {
  states.set(key, { ...(states.get(key) ?? empty), ...change });
  for (const listener of listeners) listener();
}

/** Dernières prévisions gardées sur le téléphone, puis actualisées : en mer, le réseau manque souvent. */
async function load(sailing: Sailing, force: boolean) {
  const key = keyOf(sailing);
  if (busy.has(key)) return;
  busy.add(key);
  try {
    if (!states.get(key)?.forecast) {
      const saved = await AsyncStorage.getItem(key).catch(() => null);
      if (saved) update(key, JSON.parse(saved) as Pick<WeatherState, 'forecast' | 'fetchedAt'>);
    }
    const age = Date.now() - (states.get(key)?.fetchedAt ?? 0);
    if (!force && age < freshFor) { update(key, { loading: false }); return; }
    update(key, { loading: true });
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12_000);
    try {
      const forecast = await fetchMarineForecast(sailing, controller.signal);
      if (!forecast.hours.length) throw new Error('Prévisions vides');
      const fetchedAt = Date.now();
      update(key, { forecast, fetchedAt, loading: false, failed: false });
      void AsyncStorage.setItem(key, JSON.stringify({ forecast, fetchedAt })).catch(() => undefined);
    } finally { clearTimeout(timeout); }
  } catch { update(key, { loading: false, failed: true }); }
  finally { busy.delete(key); }
}

export function useMarineWeather(sailing: Sailing | undefined): WeatherState & { reload: () => void } {
  const key = sailing ? keyOf(sailing) : '';
  const subscribe = useCallback((listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; }, []);
  const state = useSyncExternalStore(subscribe, () => states.get(key) ?? empty);
  useEffect(() => { if (sailing) void load(sailing, false); }, [key]);
  return { ...state, reload: () => { if (sailing) void load(sailing, true); } };
}
