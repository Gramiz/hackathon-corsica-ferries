import React, { useState } from 'react';
import { router } from 'expo-router';
import { findParkingSpot, firstNameOf, type ReservationView, type ScanResult } from '@corsica/shared';
import { Icon } from '../../components/Icon';
import { QrScannerDialog } from '../../components/QrScannerDialog';
import { useTrip } from '../../lib/trip-context';
import { GarageMiniPlan } from './GarageMiniPlan';
import './parking.css';

const time = (iso: string) => new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

/** Carte « Mon véhicule » de l'accueil : la place scannée au garage, et le chemin pour y retourner. */
export function VehicleCard({ view }: { view: ReservationView }) {
  const trip = useTrip();
  const [scanning, setScanning] = useState(false);
  const [message, setMessage] = useState('');
  const [issue, setIssue] = useState('');
  const vehicle = view.reservation.vehicle;
  if (!vehicle) return null;
  const parking = trip.parking;
  const spot = parking ? findParkingSpot(parking.spotId) : null;
  const others = (view.group?.members ?? []).filter(member => member.ref !== view.reservation.ref && member.parkingSpotId);
  const save = async (spotId: string) => {
    setIssue(''); setMessage('');
    const result = await trip.saveParking(spotId);
    if (result.status === 'refused') setIssue(result.message);
    else setMessage(result.status === 'offline' ? 'Place gardée sur votre téléphone. Elle sera envoyée dès que le réseau revient.' : 'Place enregistrée.');
  };
  const onScan = (result: ScanResult) => {
    setScanning(false);
    if (result.kind === 'spot') void save(result.spot.id);
    // QR code d'un palier scanné ici par erreur : on ouvre le guidage depuis ce repère.
    else if (result.kind === 'anchor') router.push(`/guidance?depart=${result.anchor.id}&vers=vehicule`);
  };
  return <section className="home-card vehicle-card" aria-labelledby="vehicle-title">
    <div className="card-head">
      <span className={`card-icon ${spot ? '' : 'card-icon--muted'}`}><Icon name="car" size={24} color={spot ? '#252B6A' : '#5A6190'} /></span>
      <div><h2 id="vehicle-title">Mon véhicule</h2><p className="card-sub">{vehicle.label}{vehicle.plate ? ` · ${vehicle.plate}` : ''}</p></div>
    </div>
    {spot && parking ? <>
      <div className="vehicle-spot">
        <div className="vehicle-spot-id"><span>Garage</span><strong>{spot.deck}</strong></div>
        <div className="vehicle-spot-id"><span>File</span><strong>{spot.lane}</strong></div>
        <div className="vehicle-spot-id"><span>Place</span><strong>{spot.number}</strong></div>
      </div>
      <GarageMiniPlan spotId={spot.id} groupSpots={others.map(member => member.parkingSpotId!)} />
      <div className="card-note vehicle-status" aria-live="polite">{parking.pending
        ? <><Icon name="clock" size={16} color="currentColor" />Gardée sur votre téléphone · envoi dès le retour du réseau</>
        : <><Icon name="check" size={16} color="currentColor" />Enregistrée à {time(parking.savedAt)} · disponible hors ligne</>}</div>
      <button className="cf-btn cf-btn--big" onClick={() => router.push('/guidance?vers=vehicule')}>Me guider jusqu’à mon véhicule<Icon name="arrow" size={20} color="currentColor" /></button>
      <div className="card-actions">
        <button className="cf-link" onClick={() => setScanning(true)}>Changer de place<Icon name="qr" size={16} color="currentColor" /></button>
        <button className="cf-link cf-link--quiet" onClick={() => { setMessage(''); void trip.clearParking().catch(() => setIssue('Impossible d’effacer la place pour le moment.')); }}>Effacer</button>
      </div>
    </> : <>
      <p className="card-text">En vous garant, <strong>scannez le QR code de votre place</strong> : elle reste sur votre téléphone, même sans réseau dans le garage, et l’application vous y ramènera avant l’arrivée.</p>
      <button className="cf-btn cf-btn--big" onClick={() => setScanning(true)}><Icon name="qr" size={20} color="currentColor" />Scanner ma place</button>
    </>}
    {others.length > 0 && <ul className="vehicle-group" aria-label="Véhicules du groupe">{others.map(member => <li key={member.ref}>
      <span className="vehicle-group-dot" aria-hidden="true" />{firstNameOf(member.holderName)} · {member.vehicleLabel ?? 'véhicule'} · place {member.parkingSpotId}
    </li>)}</ul>}
    <div className="card-note vehicle-safety"><Icon name="shield" size={16} color="currentColor" />Les garages sont fermés pendant la traversée. Ils rouvrent à l’approche de l’arrivée, sur annonce de l’équipage.</div>
    {!!message && <p className="card-note" role="status">{message}</p>}
    {!!issue && <p className="card-error" role="alert">{issue}</p>}
    {scanning && <QrScannerDialog title="Scanner ma place" hint="Visez le QR code collé sur le pilier ou au sol, à côté de votre place." onResult={onScan} onClose={() => setScanning(false)} />}
  </section>;
}
