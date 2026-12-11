import React, { useEffect, useRef, useState } from 'react';
import { useTrip } from '../../lib/trip-context';
import { introShouldPlay, markIntroDone, runIntroPreloads } from './intro-state';
import './intro.css';

// Écran d'entrée sur le site, en deux temps :
// 1. « Démarrer » : logo et bouton. Pendant que le visiteur le lit, on prépare le navire 3D.
// 2. Au clic, le navire traverse la mer pendant que le voyage se charge (barre de chargement) ;
//    l'écran s'efface quand l'animation est finie ET le voyage chargé (8 s au plus).
// Jouée à chaque chargement complet de la page d'accueil, jamais lors de la navigation interne.
// Passable d'un clic ou d'une touche, absente si l'utilisateur a demandé de réduire les animations.
const duration = 2600, maxWait = 8000;
type Phase = 'ready' | 'playing' | 'leaving' | 'hidden';

/** Conservé pour « Nouvelle session » : le retour à l'accueil par rechargement rejoue déjà l'animation. */
export function resetIntro() { /* rien à effacer */ }

export function IntroSplash() {
  const [phase, setPhase] = useState<Phase>(() => introShouldPlay() ? 'ready' : 'hidden');
  const { view, loading, error } = useTrip();
  const loaded = !!view || !!error || !loading;
  const [sailed, setSailed] = useState(false);
  const start = useRef<HTMLButtonElement>(null);

  // Écran « Démarrer » : préparation en tâche de fond, quand le navigateur est libre.
  useEffect(() => {
    if (phase !== 'ready') return;
    start.current?.focus();
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void, options?: { timeout: number }) => number }).requestIdleCallback;
    const timer = setTimeout(() => { if (idle) idle(runIntroPreloads, { timeout: 1500 }); else runIntroPreloads(); }, 400);
    return () => clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    // L'accueil monte ses cartes une fois l'écran d'entrée complètement parti.
    if (phase === 'hidden') { markIntroDone(); return; }
    if (phase === 'playing') {
      const sail = setTimeout(() => setSailed(true), duration);
      const limit = setTimeout(() => setPhase('leaving'), maxWait);
      return () => { clearTimeout(sail); clearTimeout(limit); };
    }
    if (phase === 'leaving') { const timer = setTimeout(() => setPhase('hidden'), 650); return () => clearTimeout(timer); }
  }, [phase]);
  // Fin de la traversée et voyage chargé : on laisse place à l'accueil (petit temps pour voir la barre pleine).
  useEffect(() => {
    if (phase !== 'playing' || !sailed || !loaded) return;
    const timer = setTimeout(() => setPhase('leaving'), 250); return () => clearTimeout(timer);
  }, [phase, sailed, loaded]);
  useEffect(() => {
    if (phase !== 'playing') return;
    const skip = () => setPhase('leaving');
    window.addEventListener('keydown', skip);
    return () => window.removeEventListener('keydown', skip);
  }, [phase]);

  if (phase === 'hidden') return null;
  const ready = phase === 'ready';
  return <div className={`intro intro--${phase}`} role={ready ? 'dialog' : 'presentation'} aria-label={ready ? 'Bienvenue sur Corsica Ferries' : undefined}
    onClick={ready ? undefined : () => setPhase('leaving')}>
    <div className="intro-sun" aria-hidden="true" />
    <div className="intro-brand">
      <h1 className="intro-logo"><img src="/images/logo-corsica-ferries-detoure.png" alt="Corsica Ferries" width={526} height={157} /></h1>
      <p className="intro-tagline">Bienvenue à bord</p>
      {ready ? <button ref={start} type="button" className="intro-start" onClick={() => setPhase('playing')}>Démarrer l’enregistrement</button>
        : <div className={`intro-progress ${loaded && sailed ? 'intro-progress--done' : ''}`} role="status" aria-live="polite">
          <span className="intro-progress-bar" aria-hidden="true"><span /></span>
          <span className="intro-progress-label">{loaded && sailed ? '\u00a0' : 'Chargement de votre voyage…'}</span>
        </div>}
    </div>
    <div className="intro-sea" aria-hidden="true">
      {!ready && <MegaSerena />}
      <svg className="intro-wave intro-wave--back" viewBox="0 0 1200 60" preserveAspectRatio="none"><path d="M 0 30 Q 75 10 150 30 T 300 30 T 450 30 T 600 30 T 750 30 T 900 30 T 1050 30 T 1200 30 V 60 H 0 Z" /></svg>
      <svg className="intro-wave intro-wave--front" viewBox="0 0 1200 60" preserveAspectRatio="none"><path d="M 0 30 Q 75 50 150 30 T 300 30 T 450 30 T 600 30 T 750 30 T 900 30 T 1050 30 T 1200 30 V 60 H 0 Z" /></svg>
    </div>
    {!ready && <span className="intro-skip">Toucher pour passer</span>}
  </div>;
}

// Mega Serena de profil (cap à droite), d'après la livrée réelle des navires Corsica Ferries :
// coque jaune bordée d'un filet bleu marine à la flottaison, superstructure blanche barrée de deux
// bandeaux vitrés bleu marine, cheminée bleu marine / jaune / bleu marine frappée de la tête de Maure,
// canots orange, et le vrai logo « corsica ferries · sardinia ferries » peint sur la coque.
const navy = '#1F2A6B'; const yellow = '#FFCB05'; const white = '#F4F7FB'; const shade = '#D7DEE7';
const glass = '#2E3B66'; const orange = '#EE5A2F';
function MegaSerena() {
  const windows = (x0: number, x1: number, y: number, step: number, w: number, h: number) =>
    Array.from({ length: Math.floor((x1 - x0) / step) }, (_, i) => <rect key={`${y}-${i}`} x={x0 + i * step} y={y} width={w} height={h} rx={.6} fill={glass} />);
  return <svg className="intro-ship" viewBox="0 0 420 132" role="img" aria-label="Le Mega Serena de Corsica Ferries">
    {/* Coque jaune et filet bleu marine à la flottaison */}
    <path d="M 10 58 L 352 58 Q 404 60 414 64 L 394 104 L 22 104 L 10 94 Z" fill={yellow} />
    <path d="M 20 100 L 396 100 L 394 104 L 22 104 Z" fill={navy} />
    {/* Hublots de la coque sous le pont */}
    {windows(30, 350, 62, 9, 2.6, 2.2)}
    {/* Pavois blanc de l'avant et rebord de pont */}
    <path d="M 300 50 L 352 50 Q 398 52 414 64 L 352 62 L 300 62 Z" fill={white} />
    <rect x={10} y={56} width={344} height={4} fill={shade} />
    {/* Ponts 7 et 8 : superstructure blanche et deux bandeaux vitrés bleu marine */}
    <path d="M 18 34 L 318 34 Q 330 34 334 40 L 340 56 L 18 56 Z" fill={white} />
    <rect x={18} y={38} width={316} height={4.4} fill={navy} />
    <rect x={18} y={47} width={320} height={4.4} fill={navy} />
    {/* Ponts 9 et 10 et passerelle (vitrage incliné vers l'avant) */}
    <path d="M 40 20 L 300 20 L 314 34 L 40 34 Z" fill={white} />
    {windows(46, 296, 25, 6, 3.6, 3)}
    <path d="M 120 10 L 286 10 L 298 20 L 120 20 Z" fill={white} />
    <path d="M 250 12 L 286 12 L 294 19 L 250 19 Z" fill={glass} />
    <rect x={40} y={33} width={272} height={1.4} fill={shade} />
    {/* Canots de sauvetage orange sous le pont 9 */}
    {[78, 104, 214, 240].map(x => <rect key={x} x={x} y={29} width={20} height={6} rx={3} fill={orange} stroke="#B9431F" strokeWidth={.6} />)}
    {/* Mât et cheminée au tiers arrière : bleu marine, bande jaune à la tête de Maure */}
    <rect x={270} y={0} width={1.6} height={10} fill={navy} />
    <path d="M 139 -8 L 171 -8 L 175 20 L 135 20 Z" fill={navy} />
    <path d="M 138 -1 L 172 -1 L 173.4 11 L 136.6 11 Z" fill={yellow} />
    <image href="/images/tete-de-maure.png" x={150} y={-.4} width={10.4} height={11.6} preserveAspectRatio="xMidYMid meet" />
    <path d="M 139 -10 L 171 -10 L 171 -7 L 139 -7 Z" fill="#15171D" />
    {/* Le vrai logo peint sur la coque, et le nom du navire à l'avant */}
    <image href="/images/logo-coque.png" x={52} y={70} width={276} height={30.4} preserveAspectRatio="xMidYMid meet" />
    <text x={392} y={72} textAnchor="end" className="intro-ship-name">MEGA SERENA</text>
  </svg>;
}
