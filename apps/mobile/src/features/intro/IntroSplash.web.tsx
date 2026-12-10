import React, { useEffect, useState } from 'react';
import './intro.css';

// Animation d'entrée sur le site : le navire traverse la mer sous le logo, puis l'écran s'efface.
// Une fois par visite (onglet), passable d'un clic ou d'une touche, absente si l'utilisateur
// a demandé de réduire les animations.
const introKey = 'corsica:intro-vue';
const duration = 2600;

export function resetIntro() { try { sessionStorage.removeItem(introKey); } catch { /* stockage indisponible */ } }

export function IntroSplash() {
  const [phase, setPhase] = useState<'hidden' | 'playing' | 'leaving'>(() => {
    if (typeof window === 'undefined') return 'hidden';
    try { if (sessionStorage.getItem(introKey)) return 'hidden'; } catch { /* on joue l'animation */ }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'hidden';
    if (/^\/embed/.test(window.location.pathname)) return 'hidden';
    return 'playing';
  });
  useEffect(() => {
    if (phase === 'hidden') return;
    try { sessionStorage.setItem(introKey, '1'); } catch { /* sans mémoire : rejouée au rechargement */ }
    if (phase === 'playing') { const timer = setTimeout(() => setPhase('leaving'), duration); return () => clearTimeout(timer); }
    const timer = setTimeout(() => setPhase('hidden'), 650); return () => clearTimeout(timer);
  }, [phase]);
  useEffect(() => {
    if (phase !== 'playing') return;
    const skip = () => setPhase('leaving');
    window.addEventListener('keydown', skip);
    return () => window.removeEventListener('keydown', skip);
  }, [phase]);
  if (phase === 'hidden') return null;
  return <div className={`intro ${phase === 'leaving' ? 'intro--leaving' : ''}`} role="presentation" onClick={() => setPhase('leaving')}>
    <div className="intro-sun" aria-hidden="true" />
    <div className="intro-brand">
      <p className="intro-logo">corsica ferries</p>
      <p className="intro-tagline">Bienvenue à bord</p>
    </div>
    <div className="intro-sea" aria-hidden="true">
      <MegaSerena />
      <svg className="intro-wave intro-wave--back" viewBox="0 0 1200 60" preserveAspectRatio="none"><path d="M 0 30 Q 75 10 150 30 T 300 30 T 450 30 T 600 30 T 750 30 T 900 30 T 1050 30 T 1200 30 V 60 H 0 Z" /></svg>
      <svg className="intro-wave intro-wave--front" viewBox="0 0 1200 60" preserveAspectRatio="none"><path d="M 0 30 Q 75 50 150 30 T 300 30 T 450 30 T 600 30 T 750 30 T 900 30 T 1050 30 T 1200 30 V 60 H 0 Z" /></svg>
    </div>
    <span className="intro-skip">Toucher pour passer</span>
  </div>;
}

// Mega Serena de profil (cap à droite), avec la livrée de la maquette 3D de l'appli : carène rouge,
// filet bleu marine, coque jaune, pavois et superstructure blancs à hublots, cheminée bleu
// marine / jaune / bleu marine, canots orange, lettrage « corsica ferries » et tête de Maure.
const navy = '#252B6A'; const yellow = '#FFDD32'; const white = '#F4F7FB'; const shade = '#D7DEE7';
const red = '#B3352E'; const glass = '#2E3B66'; const orange = '#EE5A2F';
function MegaSerena() {
  const windows = (x0: number, x1: number, y: number, step: number, w: number, h: number) =>
    Array.from({ length: Math.floor((x1 - x0) / step) }, (_, i) => <rect key={`${y}-${i}`} x={x0 + i * step} y={y} width={w} height={h} rx={.6} fill={glass} />);
  return <svg className="intro-ship" viewBox="0 0 420 132" role="img" aria-label="Le Mega Serena de Corsica Ferries">
    {/* Carène et coque */}
    <path d="M 14 98 L 392 98 L 384 112 L 30 112 Z" fill={red} />
    <path d="M 10 58 L 352 58 Q 404 60 414 64 L 394 100 L 22 100 L 10 90 Z" fill={yellow} />
    <path d="M 22 99 L 394 99 L 392 102 L 24 102 Z" fill={navy} />
    {/* Pavois blanc de l'avant et rebord de pont */}
    <path d="M 300 50 L 352 50 Q 398 52 414 64 L 352 62 L 300 62 Z" fill={white} />
    <rect x={10} y={56} width={344} height={4} fill={shade} />
    {/* Portes arrière des garages */}
    <rect x={10} y={64} width={6} height={26} fill="#F2C200" />
    {/* Ponts 7 et 8 : longs étages à hublots */}
    <path d="M 18 34 L 318 34 Q 330 34 334 40 L 340 56 L 18 56 Z" fill={white} />
    {windows(24, 330, 38, 7, 4.4, 3.4)}
    {windows(24, 334, 47, 7, 4.4, 3.4)}
    <rect x={18} y={44} width={318} height={1.2} fill={shade} />
    {/* Ponts 9 et 10 et passerelle (vitrage incliné vers l'avant) */}
    <path d="M 40 20 L 300 20 L 314 34 L 40 34 Z" fill={white} />
    {windows(46, 296, 25, 6, 3.6, 3)}
    <path d="M 120 10 L 286 10 L 298 20 L 120 20 Z" fill={white} />
    <path d="M 250 12 L 286 12 L 294 19 L 250 19 Z" fill={glass} />
    <rect x={40} y={33} width={272} height={1.4} fill={shade} />
    {/* Canots de sauvetage orange sous le pont 9 */}
    {[78, 104, 214, 240].map(x => <rect key={x} x={x} y={29} width={20} height={6} rx={3} fill={orange} stroke="#B9431F" strokeWidth={.6} />)}
    {/* Mât et cheminée au tiers arrière */}
    <rect x={270} y={0} width={1.6} height={10} fill={navy} />
    <path d="M 140 -4 L 170 -4 L 174 20 L 136 20 Z" fill={navy} />
    <path d="M 139 2 L 171 2 L 172 9 L 138 9 Z" fill={yellow} />
    <path d="M 140 -6 L 170 -6 L 170 -3 L 140 -3 Z" fill="#15171D" />
    {/* Lettrage de la coque : « corsica ferries », tête de Maure, nom du navire */}
    <text x={118} y={84} textAnchor="middle" className="intro-ship-brand">corsica ferries</text>
    <MoorHead x={206} y={78} />
    <text x={292} y={84} textAnchor="middle" className="intro-ship-brand">sardinia ferries</text>
    <text x={386} y={72} textAnchor="end" className="intro-ship-name">MEGA SERENA</text>
  </svg>;
}
/** Tête de Maure de profil (bandeau blanc noué), comme sur la coque du modèle 3D. */
function MoorHead({ x, y }: { x: number; y: number }) {
  return <g transform={`translate(${x} ${y}) scale(.95)`}>
    <path d="M -5 9 L 5 9 L 4 5 L 6.5 3.4 L 5.4 2 L 7.4 0.4 L 6 -1.2 L 6.6 -4 Q 6.6 -10 0 -10.6 Q -7 -10.4 -7.4 -3.4 Q -7.6 2 -5 4.6 Z" fill="#15192F" />
    <path d="M -7.6 -6.4 Q 0 -8.2 6.8 -6.6 L 6.8 -4.2 Q 0 -5.8 -7.8 -3.6 Z" fill="#FFFFFF" />
    <path d="M -7.4 -5.6 Q -11 -6.6 -12.2 -3 Q -10.4 -3.8 -9.6 -2.2 Q -9 -4 -7.6 -4 Z" fill="#FFFFFF" />
  </g>;
}
