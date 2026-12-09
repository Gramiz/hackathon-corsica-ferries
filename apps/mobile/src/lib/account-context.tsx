import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiUrl } from './api';
export interface Account { id: string; name: string; email: string; groupId: string; }
interface AccountSession { token: string; account: Account; }
interface AccountContextValue { account: Account | null; ready: boolean; authenticate: (mode: 'login' | 'register', email: string, password: string, name?: string) => Promise<void>; logout: () => Promise<void>; }
const Context = createContext<AccountContextValue | null>(null);
const key = `account:${apiUrl}`;
async function request(path: string, init?: RequestInit) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(`${apiUrl}/account/${path}`, { ...init, headers: { 'Content-Type': 'application/json', ...init?.headers }, signal: controller.signal });
    const value = await response.json();
    if (!response.ok) throw new Error(value.message ?? 'Le compte est momentanément indisponible.');
    return value;
  } finally { clearTimeout(timer); }
}
export function AccountProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AccountSession | null>(null); const [ready, setReady] = useState(false);
  const generation = useRef(0);
  useEffect(() => {
    let alive = true; const version = generation.current;
    void AsyncStorage.getItem(key).then(async cached => {
      if (!cached) return;
      const stored = JSON.parse(cached) as AccountSession;
      try { const account = await request('me', { headers: { Authorization: `Bearer ${stored.token}` } }); if (alive && generation.current === version) setSession({ ...stored, account }); }
      catch { /* En absence de validation serveur, aucun compte n’est présenté comme connecté. */ }
    }).catch(() => undefined).finally(() => { if (alive) setReady(true); });
    return () => { alive = false; };
  }, []);
  const authenticate = async (mode: 'login' | 'register', email: string, password: string, name?: string) => {
    generation.current++;
    const next = await request(mode, { method: 'POST', body: JSON.stringify({ email, password, ...(mode === 'register' ? { name } : {}) }) }) as AccountSession;
    await AsyncStorage.setItem(key, JSON.stringify(next)); setSession(next); setReady(true);
  };
  const logout = async () => {
    generation.current++;
    const previous = session;
    await AsyncStorage.removeItem(key); setSession(null);
    if (previous) { try { await request('logout', { method: 'POST', headers: { Authorization: `Bearer ${previous.token}` } }); } catch { /* La session locale est fermée même hors connexion. */ } }
  };
  return <Context.Provider value={{ account: session?.account ?? null, ready, authenticate, logout }}>{children}</Context.Provider>;
}
export function useAccount() { const value = useContext(Context); if (!value) throw new Error('AccountProvider manquant'); return value; }
