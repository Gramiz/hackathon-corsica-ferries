import React, { useMemo } from 'react';
import { Icon } from '../../components/Icon';
import { resetIntro } from '../intro/IntroSplash';
import './checkin.css';

/** Résumé du billet gardé au moment de l'enregistrement (la session, elle, est fermée). */
export interface CheckInSummary { ref: string; firstName: string; cabins: string[]; departure: string; arrival: string; date: string; departureTime: string; boardingOpens: string; vessel: string }
export const checkInKey = 'corsica:enregistrement';

export default function CheckedInScreen() {
  const summary = useMemo<CheckInSummary | null>(() => {
    try { const raw = sessionStorage.getItem(checkInKey); return raw ? JSON.parse(raw) as CheckInSummary : null; } catch { return null; }
  }, []);
  const date = summary ? new Date(`${summary.date}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
  const restart = () => {
    try { sessionStorage.removeItem(checkInKey); } catch { /* rien à effacer */ }
    // Nouvelle visite : le site est rechargé, l'animation d'entrée se rejoue.
    resetIntro(); window.location.assign('/');
  };
  return <main className="checkin">
    <div className="checkin-card" role="status" aria-live="polite">
      <div className="checkin-badge" aria-hidden="true">
        <svg viewBox="0 0 52 52"><circle className="checkin-circle" cx="26" cy="26" r="24" /><path className="checkin-tick" d="M 15 27 L 23 35 L 38 18" /></svg>
      </div>
      <div className="checkin-logo"><img src="/images/logo-corsica-ferries-detoure.png" alt="Corsica Ferries" width={526} height={157} /></div>
      <h1>Vous êtes enregistré{summary?.firstName ? `, ${summary.firstName}` : ''}</h1>
      <p className="checkin-text">Votre enregistrement est confirmé et votre session est terminée. Il n’y a plus rien à faire : présentez-vous au port avec votre carte d’embarquement.</p>
      {summary && <dl className="checkin-facts">
        <div><dt>Traversée</dt><dd>{summary.departure} → {summary.arrival}</dd></div>
        <div><dt>Départ</dt><dd>{date} · {summary.departureTime}</dd></div>
        <div><dt>Embarquement</dt><dd>dès {summary.boardingOpens}</dd></div>
        <div><dt>{summary.cabins.length > 1 ? 'Cabines' : 'Cabine'}</dt><dd>{summary.cabins.length ? summary.cabins.join(' · ') : 'Sans cabine'}</dd></div>
        <div><dt>Navire</dt><dd>{summary.vessel}</dd></div>
        <div><dt>Référence</dt><dd>{summary.ref}</dd></div>
      </dl>}
      <div className="checkin-wish"><Icon name="ferry" size={20} color="currentColor" />Bon voyage !</div>
      <button className="cf-btn" onClick={restart}>Nouvelle session<Icon name="arrow" size={18} color="currentColor" /></button>
    </div>
  </main>;
}
