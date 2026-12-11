import React, { useEffect, useState } from 'react';
import type { Sailing } from '@corsica/shared';
import { Icon } from '../../components/Icon';
import { beaufort, comfortAdvice, compassPoint, fetchMarineForecast, maxOf, seaState, weatherKind, type MarineForecast } from './marine-weather';
import './weather.css';

type State = { status: 'loading' } | { status: 'error' } | { status: 'ready'; forecast: MarineForecast };
const one = (value: number) => value.toLocaleString('fr-FR', { maximumFractionDigits: 1 });

/** Carte « Météo marine » de l'accueil (web) : vagues, vent et températures sur la traversée. */
export function MarineWeatherCard({ sailing }: { sailing: Sailing }) {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setState({ status: 'loading' });
    fetchMarineForecast(sailing, controller.signal)
      .then(forecast => setState(forecast.hours.length ? { status: 'ready', forecast } : { status: 'error' }))
      .catch(() => { if (!controller.signal.aborted) setState({ status: 'error' }); });
    return () => controller.abort();
  }, [sailing.id, sailing.date, sailing.departure, sailing.arrival, attempt]);

  return <section className="home-card wx-card" aria-labelledby="weather-title" aria-busy={state.status === 'loading'}>
    <div className="card-head">
      <span className="card-icon card-icon--sea"><Icon name="waves" size={24} color="#FFFFFF" /></span>
      <div><h2 id="weather-title">Météo marine</h2>
        <p className="card-sub">{state.status === 'ready' && !state.forecast.forCrossing ? 'Conditions actuelles en mer' : `${sailing.departure} → ${sailing.arrival}, pendant la traversée`}</p></div>
    </div>
    {state.status === 'loading' && <div className="wx-skeleton cf-loading-box" role="status" aria-label="Chargement des prévisions"><span className="cf-loading" aria-hidden="true">Chargement…</span></div>}
    {state.status === 'error' && <div className="wx-error"><p>Prévisions indisponibles pour le moment.</p><button className="cf-btn cf-btn--small cf-btn--ghost" onClick={() => setAttempt(n => n + 1)}>Réessayer</button></div>}
    {state.status === 'ready' && <Forecast forecast={state.forecast} />}
  </section>;
}

function Forecast({ forecast }: { forecast: MarineForecast }) {
  const { hours, forCrossing, partial } = forecast;
  const wave = maxOf(hours.map(hour => hour.wave)) ?? 0;
  const wind = maxOf(hours.map(hour => hour.wind));
  const gusts = maxOf(hours.map(hour => hour.gusts));
  const sea = maxOf(hours.map(hour => hour.sea));
  const airs = hours.map(hour => hour.air).filter((value): value is number => value !== null);
  const state = seaState(wave);
  const windiest = hours.reduce((best, hour) => (hour.wind ?? -1) > (best.wind ?? -1) ? hour : best, hours[0]!);
  const sky = weatherKind(hours[Math.floor(hours.length / 2)]!.code);
  // Une barre toutes les 2 heures environ, pour garder la frise lisible.
  const step = Math.max(1, Math.ceil(hours.length / 7));
  const strip = hours.filter((_, index) => index % step === 0);
  const scale = Math.max(1, wave);

  return <>
    <div className={`wx-state wx-level-${Math.min(state.level, 4)}`}>
      <div>
        <p className="wx-kicker">Mer {forCrossing ? 'prévue' : 'actuellement'}</p>
        <p className="wx-label">{state.label}</p>
      </div>
      <p className="wx-advice">{comfortAdvice(state.level)}</p>
    </div>
    <dl className="wx-stats">
      <div><dt><Icon name="waves" size={16} color="currentColor" />Vagues</dt><dd>jusqu’à {one(wave)} m</dd></div>
      <div><dt><Icon name="wind" size={16} color="currentColor" />Vent</dt><dd>{wind === null ? '—' : <>{Math.round(wind)} nœuds{windiest.windDirection !== null && ` ${compassPoint(windiest.windDirection)}`}<small>force {beaufort(wind)}{gusts !== null && ` · rafales ${Math.round(gusts)}`}</small></>}</dd></div>
      <div><dt><Icon name="water" size={16} color="currentColor" />Eau</dt><dd>{sea === null ? '—' : `${one(sea)} °C`}</dd></div>
      <div><dt><Icon name={sky.icon} size={16} color="currentColor" />Air</dt><dd>{airs.length ? (Math.round(Math.min(...airs)) === Math.round(Math.max(...airs)) ? `${Math.round(airs[0]!)} °C` : `${Math.round(Math.min(...airs))} à ${Math.round(Math.max(...airs))} °C`) : '—'}<small>{sky.label}</small></dd></div>
    </dl>
    <div className="wx-strip" role="img" aria-label={`Hauteur des vagues heure par heure, jusqu’à ${one(wave)} mètres`}>
      {strip.map(hour => <div key={hour.time} className="wx-bar">
        <span className="wx-bar-value">{hour.wave === null ? '' : one(hour.wave)}</span>
        <span className="wx-bar-track"><span className={`wx-bar-fill wx-level-${Math.min(seaState(hour.wave ?? 0).level, 4)}`} style={{ height: `${Math.max(6, ((hour.wave ?? 0) / scale) * 100)}%` }} /></span>
        <span className="wx-bar-time">{hour.time.slice(11, 13)} h</span>
      </div>)}
    </div>
    {partial && <p className="wx-partial">Prévisions disponibles jusqu’à {hours[hours.length - 1]!.time.slice(11, 13)} h : elles s’affineront à l’approche du départ.</p>}
    <p className="wx-source">Prévisions Open-Meteo au milieu de la route · hauteur des vagues en mètres.</p>
  </>;
}
