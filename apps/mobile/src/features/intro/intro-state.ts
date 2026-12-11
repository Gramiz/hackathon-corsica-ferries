import { useSyncExternalStore } from 'react';

// Fin de l'animation d'entrée (web) : l'accueil attend ce signal pour monter ses cartes,
// afin que l'animation reste fluide (pas de rendu 3D ni de requêtes pendant qu'elle joue).
const homePath = /^\/(index)?\/?$/;

/** L'animation d'entrée doit-elle jouer à ce chargement de page ? */
export function introShouldPlay() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  if (!homePath.test(window.location.pathname)) return false;
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

let done = !introShouldPlay();
const listeners = new Set<() => void>();
export function markIntroDone() {
  if (done) return;
  done = true; listeners.forEach(listener => listener());
}
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
/** true une fois l'animation d'entrée terminée (ou si elle ne joue pas). */
export function useIntroDone() {
  return useSyncExternalStore(subscribe, () => done, () => true);
}
