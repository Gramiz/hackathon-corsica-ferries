import React from 'react';
import { router } from 'expo-router';
import { initialsOf } from '@corsica/shared';
import { useTrip } from '../lib/trip-context';

/** En-tête web : bloc jaune avec le logo Corsica Ferries (tête de Maure et nom), lien « Mon voyage » et avatar du voyageur connecté. */
export function SiteHeader({ current = true, children }: { current?: boolean; children?: React.ReactNode }) {
  const { view } = useTrip();
  const name = view?.reservation.holderName;
  const go = (event: React.MouseEvent) => { event.preventDefault(); router.navigate('/'); };
  return <header className="cf-header">
    <a className="cf-logo" href="/" onClick={go} aria-label="Corsica Ferries, accueil"><span className="cf-logo-mark" aria-hidden="true" /></a>
    <nav className="cf-nav" aria-label="Navigation principale">
      <a href="/" onClick={go} aria-current={current ? 'page' : undefined}>Mon voyage</a>
      {children}
    </nav>
    <div className="cf-account" aria-label={name ? `Connecté : ${name}` : 'Compte'}>
      <span className="cf-account-name">{name?.split(' ')[0] ?? ''}</span>
      <span className="cf-avatar" aria-hidden="true">{name ? initialsOf(name) : '·'}</span>
    </div>
  </header>;
}
