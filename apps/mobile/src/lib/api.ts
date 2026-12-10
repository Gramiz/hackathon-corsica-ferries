import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import type { DemoSession, Role } from '@corsica/shared';

const metroHost = Constants.expoConfig?.hostUri?.split(':')[0];
export const apiUrl = (process.env.EXPO_PUBLIC_API_URL ?? `http://${metroHost ?? (Platform.OS === 'android' ? '10.0.2.2' : 'localhost')}:3001`).replace(/\/$/, '');
const sessions = new Map<string, Promise<DemoSession>>();
const sessionKey = (role: Role, group: string) => `corsica:${apiUrl}:${role}:${group}`;

async function request(path: string, init?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try { return await fetch(`${apiUrl}${path}`, { ...init, signal: controller.signal }); }
  catch { throw new Error('Connexion impossible. Vérifiez le réseau puis réessayez.'); }
  finally { clearTimeout(timeout); }
}

export async function getSession(role: Role, groupCode = 'CORSICA'): Promise<DemoSession> {
  const key = sessionKey(role, groupCode);
  if (!sessions.has(key)) {
    const pending = (async () => {
      const stored = await AsyncStorage.getItem(key);
      if (stored) return JSON.parse(stored) as DemoSession;
      const response = await request('/demo/sessions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role, groupCode }) });
      if (!response.ok) throw new Error('Impossible de démarrer la session de démonstration.');
      const session = await response.json() as DemoSession;
      await AsyncStorage.setItem(key, JSON.stringify(session));
      return session;
    })();
    sessions.set(key, pending);
    pending.catch(() => sessions.delete(key));
  }
  return sessions.get(key)!;
}
/** Refus du serveur (statut HTTP) ; une panne réseau lève une autre erreur. */
export class ApiError extends Error { constructor(readonly status: number, message: string) { super(message); } }
export async function api<T>(path: string, role: Role, group: string, init?: RequestInit, retry = true): Promise<T> {
  const session = await getSession(role, group);
  const response = await request(path, { ...init, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.token}`, ...init?.headers } });
  if (response.status === 401 && retry) {
    const key = sessionKey(role, group);
    sessions.delete(key); await AsyncStorage.removeItem(key);
    return api(path, role, group, init, false);
  }
  if (!response.ok) { const data = await response.json().catch(() => ({})) as { message?: string }; throw new ApiError(response.status, data.message ?? 'Le service ne répond pas. Réessayez.'); }
  return response.json() as Promise<T>;
}
