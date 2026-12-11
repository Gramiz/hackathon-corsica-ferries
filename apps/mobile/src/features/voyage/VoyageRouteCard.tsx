import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { Sailing } from '@corsica/shared';
import { Icon } from '../../components/Icon';
import { VoyageScene, type CameraMode } from './VoyageScene';
import { crossingTimes, routeLength, routeOf, untilLabel } from './voyage-route';
import './voyage.css';

const replayMs = 9000;
const clock = (ms: number) => new Date(ms).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
const prefersReducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Carte « Votre trajet » de l'accueil (web) : la route de la traversée et le navire en 3D. */
export function VoyageRouteCard({ sailing }: { sailing: Sailing }) {
  const route = useMemo(() => routeOf(sailing), [sailing.departure, sailing.arrival]);
  const miles = useMemo(() => routeLength(route.points), [route]);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(timer); }, []);
  const times = crossingTimes(sailing, now);
  const hours = (times.end - times.start) / 3600000;

  // Position affichée : l'avancement réel, sauf pendant une simulation (lecture ou curseur).
  const [manual, setManual] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [mode, setMode] = useState<CameraMode>('overview');
  const reduceMotion = useMemo(prefersReducedMotion, []);
  const shown = manual ?? times.progress;
  const progress = useRef(shown); progress.current = shown;
  // La scène est rendue à la demande : une nouvelle image quand le navire avance ou que la vue change.
  const redraw = useRef<(() => void) | null>(null);
  useEffect(() => { redraw.current?.(); }, [shown, mode]);

  useEffect(() => { setManual(null); setPlaying(false); }, [sailing.id]);
  useEffect(() => {
    if (!playing) return;
    if (reduceMotion) { setManual(1); setPlaying(false); return; }
    const from = manual !== null && manual < 1 ? manual : 0;
    const started = performance.now() - from * replayMs;
    let frame = requestAnimationFrame(function step(at) {
      const value = Math.min(1, (at - started) / replayMs);
      setManual(value);
      if (value < 1) frame = requestAnimationFrame(step); else setPlaying(false);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const simulating = manual !== null;
  const status = simulating
    ? `Simulation · vers ${clock(times.start + shown * (times.end - times.start))} à bord`
    : times.phase === 'before' ? `À quai à ${sailing.departure} · départ ${untilLabel(times.start - now)}`
    : times.phase === 'sea' ? `En mer · arrivée prévue à ${sailing.arrivalTime}`
    : `Arrivé à ${sailing.arrival}`;
  const remaining = Math.round(miles * (1 - shown));

  return <section className="home-card voyage-card" aria-labelledby="voyage-title">
    <div className="card-head">
      <span className="card-icon card-icon--voyage"><Icon name="ferry" size={24} color="#FFFFFF" /></span>
      <div><h2 id="voyage-title">Votre trajet</h2><p className="card-sub">{sailing.departure} → {sailing.arrival} à bord du {sailing.vesselName}</p></div>
    </div>

    <div className="voyage-stage">
      <VoyageScene route={route.points} from={{ name: sailing.departure, at: route.from }} to={{ name: sailing.arrival, at: route.to }}
        progress={progress} mode={mode} reduceMotion={reduceMotion} redraw={redraw} />
      <p className={`voyage-status${simulating ? ' voyage-status--sim' : ''}`} role="status" aria-live="polite">{status}</p>
      <div className="voyage-views" role="group" aria-label="Point de vue">
        <button aria-pressed={mode === 'overview'} onClick={() => setMode('overview')}>Vue d’ensemble</button>
        <button aria-pressed={mode === 'follow'} onClick={() => setMode('follow')}>Suivre le navire</button>
      </div>
    </div>

    <div className="voyage-controls">
      <button className="cf-btn cf-btn--small" onClick={() => { if (playing) setPlaying(false); else { if (manual !== null && manual >= 1) setManual(0); setPlaying(true); } }}>
        <Icon name={playing ? 'pause' : 'play'} size={18} color="currentColor" />{playing ? 'Pause' : simulating && shown < 1 ? 'Reprendre' : 'Voir la traversée'}
      </button>
      <label className="voyage-slider">
        <span className="sr-only">Position du navire sur le trajet</span>
        <input type="range" min={0} max={1000} value={Math.round(shown * 1000)}
          aria-valuetext={`${Math.round(shown * 100)} % du trajet, ${remaining} milles restants`}
          onChange={event => { setPlaying(false); setManual(Number(event.target.value) / 1000); }} />
      </label>
      {simulating && <button className="cf-link cf-link--quiet" onClick={() => { setPlaying(false); setManual(null); }}><Icon name="reset" size={16} color="currentColor" />Position réelle</button>}
    </div>

    <dl className="voyage-facts">
      <div><dt>Distance</dt><dd>{Math.round(miles)} milles<small>{Math.round(miles * 1.852)} km</small></dd></div>
      <div><dt>Durée</dt><dd>{sailing.departureTime} → {sailing.arrivalTime}<small>{Math.round(hours * 10) / 10} h de mer</small></dd></div>
      <div><dt>Vitesse moyenne</dt><dd>{Math.round(miles / hours)} nœuds<small>{Math.round(miles * 1.852 / hours)} km/h</small></dd></div>
      <div><dt>Restant</dt><dd>{remaining} milles<small>{Math.round(shown * 100)} % parcouru</small></dd></div>
    </dl>
  </section>;
}
