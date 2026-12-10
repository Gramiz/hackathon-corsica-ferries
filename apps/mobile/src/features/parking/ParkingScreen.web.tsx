import React, { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { findParkingSpot } from '@corsica/shared';
import { Icon } from '../../components/Icon';
import { SiteHeader } from '../../components/SiteHeader';
import { useTrip } from '../../lib/trip-context';
import { GarageMiniPlan } from './GarageMiniPlan';
import './parking.css';

// Page ouverte par le QR code d'une place (…/parking?place=3-B-12), avec l'appareil photo du
// téléphone ou le scanner de l'application : on confirme, puis la place est gardée.
export default function ParkingScreen() {
  const { place } = useLocalSearchParams<{ place?: string }>();
  const trip = useTrip();
  const spot = place ? findParkingSpot(place) : null;
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'offline'>('idle');
  const [issue, setIssue] = useState('');
  const vehicle = trip.view?.reservation.vehicle ?? null;
  const already = !!spot && trip.parking?.spotId === spot.id;
  const save = async () => {
    if (!spot) return;
    setState('saving'); setIssue('');
    const result = await trip.saveParking(spot.id);
    if (result.status === 'refused') { setIssue(result.message); setState('idle'); }
    else setState(result.status === 'offline' ? 'offline' : 'saved');
  };
  const home = () => router.replace('/');
  return <div className="cf-page-scroll"><SiteHeader current={false} /><main className="parking-page">
    <section className="parking-card" aria-labelledby="parking-title">
      {!spot ? <>
        <p className="parking-kicker">QR code de place</p>
        <h1 id="parking-title">Place introuvable</h1>
        <p>Ce QR code ne correspond à aucune place du navire. Le code imprimé ressemble à <strong>3-B-12</strong> : vous pouvez le saisir depuis la carte « Mon véhicule ».</p>
        <button className="cf-btn" onClick={home}>Revenir à mon billet</button>
      </> : <>
        <p className="parking-kicker">Garage {spot.deck} · file {spot.lane}</p>
        <h1 id="parking-title">Place {spot.id}</h1>
        <GarageMiniPlan spotId={spot.id} />
        {state === 'saved' || state === 'offline' || (already && state === 'idle') ? <>
          <div className="parking-done" role="status"><span className="parking-done-icon"><Icon name="check" size={20} color="#FFFFFF" /></span>
            {state === 'offline' ? 'Place gardée sur votre téléphone. Elle sera envoyée dès que le réseau revient.' : `Place enregistrée${vehicle ? ` pour ${vehicle.label.split(' · ').at(-1)}` : ''}.`}</div>
          <p>Avant l’arrivée, l’application vous guidera jusqu’ici depuis votre cabine ou le salon. Les garages sont fermés pendant la traversée.</p>
          <div className="parking-actions">
            <button className="cf-btn" onClick={home}>Revenir à mon billet<Icon name="arrow" size={18} color="currentColor" /></button>
            <button className="cf-btn cf-btn--ghost" onClick={() => router.replace(`/guidance?depart=${spot.id}`)}>Me guider vers ma cabine ou un service</button>
          </div>
        </> : trip.loading && !trip.view ? <p role="status">Chargement de votre billet…</p>
          : !vehicle ? <>
            <p>Votre billet <strong>{trip.ref}</strong> ne comprend pas de véhicule : il n’y a pas de place à enregistrer.</p>
            <div className="parking-actions">
              <button className="cf-btn cf-btn--ghost" onClick={() => router.replace(`/guidance?depart=${spot.id}`)}>Me situer ici et me guider</button>
              <button className="cf-link" onClick={home}>Revenir à mon billet</button>
            </div>
          </> : <>
            <p>Enregistrer cette place pour <strong>{vehicle.label}</strong>{vehicle.plate ? ` (${vehicle.plate})` : ''} ? {trip.parking ? `Elle remplacera la place ${trip.parking.spotId}.` : ''}</p>
            <div className="parking-actions">
              <button className="cf-btn cf-btn--big" disabled={state === 'saving'} onClick={() => void save()}><Icon name="car" size={20} color="currentColor" />{state === 'saving' ? 'Enregistrement…' : 'Enregistrer ma place'}</button>
              <button className="cf-link" onClick={home}>Annuler</button>
            </div>
          </>}
        {!!issue && <p className="card-error" role="alert">{issue}</p>}
      </>}
    </section>
  </main></div>;
}
