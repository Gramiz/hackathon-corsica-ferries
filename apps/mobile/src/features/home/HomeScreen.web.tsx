import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { decorativeBoardingCells, arrivalDayOffset, boardingDayLabel as dayLabel, demoBoardingWindow as boarding, cabins as catalog, describeCabinTypes, firstNameOf, maxGroupMembers, type RecordedCabin, type ReservationView } from '@corsica/shared';
import { Icon } from '../../components/Icon';
import { useTrip } from '../../lib/trip-context';
import { useReservation } from '../../lib/reservation-context';
import { MarineWeatherCard } from '../weather/MarineWeatherCard';
import { ServicesCard } from '../services/ServicesCard';
import { VoyageRouteCard } from '../voyage/VoyageRouteCard';
import { useIntroDone } from '../intro/intro-state';
import { checkInKey, type CheckInSummary } from '../checkin/CheckedInScreen.web';
import './home.css';

const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? 's' : ''}`;
/** Accueil du voyageur connecté : billet, cabines, voyager ensemble. */
export default function HomeScreen() {
  const trip = useTrip();
  const { view, loading, error, recorded } = trip;
  // Les cartes (dont la carte 3D et la météo) ne sont montées qu'après l'animation d'entrée.
  const introDone = useIntroDone();
  // La confirmation doit être visible : au retour sur l'accueil, on remonte en haut de la page.
  useFocusEffect(useCallback(() => {
    if (!recorded) return;
    const frame = requestAnimationFrame(() => document.querySelector('.cf-page-scroll')?.scrollTo({ top: 0, behavior: 'smooth' }));
    return () => cancelAnimationFrame(frame);
  }, [recorded]));
  useEffect(() => {
    if (!recorded) return;
    const timer = setTimeout(trip.dismissRecorded, 12000); return () => clearTimeout(timer); }, [recorded]);
  const firstName = view ? firstNameOf(view.reservation.holderName) : '';
  return <div className="home-page">
    {/* Fond : le Mega Serena en photo, fondu dans la page (bandeau du haut et bas de page). */}
    <div className="home-backdrop" aria-hidden="true"><div className="home-backdrop-photo" /><svg className="home-backdrop-waves" viewBox="0 0 1440 120" preserveAspectRatio="none">
      <path d="M0 70 C 240 30 480 110 720 70 S 1200 30 1440 70" /><path d="M0 92 C 260 60 500 122 760 90 S 1220 62 1440 92" />
    </svg></div>
    <main className="home">
    {recorded && <div className="home-banner" role="status">
      <span className="home-banner-icon"><Icon name="check" size={20} color="#FFFFFF" /></span>
      <strong>{view?.cabins.length === 1 ? 'Votre cabine a bien été enregistrée' : 'Vos cabines ont bien été enregistrées'}</strong>
      <button aria-label="Masquer le message" onClick={trip.dismissRecorded}><Icon name="close" size={20} color="currentColor" /></button>
    </div>}
    <section className="home-hero">
      <div>
        <p className="home-hello">{firstName ? `Bonjour ${firstName}` : 'Bonjour'}</p>
        <h1>{recorded ? 'Tout est prêt pour votre traversée' : 'Votre traversée'}</h1>
      </div>
      {view && <CheckInButton view={view} />}
    </section>
    {introDone && error && !view && <div className="home-card home-error" role="alert"><p>{error}</p><button className="cf-btn" onClick={() => void trip.refresh()}>Réessayer</button></div>}
    {(!introDone || (!view && loading)) && <div className="home-grid" aria-busy="true" role="status" aria-label="Chargement de votre voyage">
      <div className="home-card home-skeleton cf-loading-box" style={{ minHeight: 360 }}><span className="cf-loading">Chargement…</span></div>
      <div className="home-side">
        <div className="home-card home-skeleton cf-loading-box" style={{ minHeight: 220 }}><span className="cf-loading">Chargement…</span></div>
        <div className="home-card home-skeleton cf-loading-box" style={{ minHeight: 220 }}><span className="cf-loading">Chargement…</span></div>
      </div>
    </div>}
    {view && introDone && <div className="home-grid">
      <div className="home-main">
        <BoardingPass view={view} />
        <VoyageRouteCard sailing={view.sailing} />
      </div>
      <div className="home-side">
        <CabinCard view={view} />
        <GroupCard view={view} />
        <MarineWeatherCard sailing={view.sailing} />
      </div>
      {/* Services à bord : sur toute la largeur, sous les deux colonnes. */}
      <div className="home-wide"><ServicesCard view={view} /></div>
    </div>}
    <DemoSwitcher />
  </main>
    <footer className="home-footer" aria-label="Le Mega Serena">
      <div className="home-footer-photo" aria-hidden="true" />
      <p><strong>Mega Serena</strong>Bon voyage à bord avec Corsica Ferries</p>
    </footer>
  </div>;
}

/** « S'enregistrer » : confirme l'enregistrement, ferme la session et affiche « Vous êtes enregistré ». */
function CheckInButton({ view }: { view: ReservationView }) {
  const trip = useTrip();
  const [confirming, setConfirming] = useState(false);
  const { reservation, sailing, cabins } = view;
  const missing = Math.max(0, reservation.cabinCount - cabins.length);
  const checkIn = () => {
    const summary: CheckInSummary = {
      ref: reservation.ref, firstName: firstNameOf(reservation.holderName), cabins: cabins.map(cabin => cabin.id),
      departure: sailing.departure, arrival: sailing.arrival, date: sailing.date, departureTime: sailing.departureTime,
      boardingOpens: boarding(sailing).opens, vessel: sailing.vesselName,
    };
    try { sessionStorage.setItem(checkInKey, JSON.stringify(summary)); } catch { /* page sans résumé */ }
    trip.endSession(); router.replace('/enregistre');
  };
  return <div className="home-checkin">
    {!confirming
      ? <button className="cf-btn cf-btn--big home-checkin-btn" onClick={() => setConfirming(true)}><Icon name="check" size={20} color="currentColor" />S’enregistrer</button>
      : <div className="home-checkin-confirm" role="group" aria-label="Confirmer l’enregistrement">
        <p>{missing > 0 ? `Il reste ${plural(missing, 'cabine')} à choisir. S’enregistrer quand même ? ` : ''}Votre session se terminera après l’enregistrement.</p>
        <div><button className="cf-btn" onClick={checkIn}>Confirmer</button><button className="cf-link cf-link--quiet" onClick={() => setConfirming(false)}>Annuler</button></div>
      </div>}
  </div>;
}

function BoardingPass({ view }: { view: ReservationView }) {
  const { reservation, sailing, cabins } = view;
  const times = boarding(sailing);
  const nextDay = arrivalDayOffset(sailing);
  const adults = reservation.passengers.filter(item => item.kind === 'adult').length;
  const children = reservation.passengers.filter(item => item.kind === 'child').length;
  const babies = reservation.passengers.filter(item => item.kind === 'baby').length;
  const detail = [adults && plural(adults, 'adulte'), children && plural(children, 'enfant'), babies && plural(babies, 'bébé')].filter(Boolean).join(' · ');
  const cabinText = reservation.cabinCount === 0 ? 'Sans cabine' : cabins.length ? cabins.map(cabin => cabin.id).join(' · ') : reservation.cabinTypes?.length ? `${describeCabinTypes(reservation.cabinTypes)} · numéros à choisir` : `${plural(reservation.cabinCount, 'cabine')} à choisir`;
  return <article className="home-card pass" aria-label="Carte d’embarquement">
    <div className="pass-body">
      <div className="pass-main">
        <div className="pass-top"><span className="pass-kicker">Carte d’embarquement</span><span className="pass-ref">Réf. <strong>{reservation.ref}</strong></span></div>
        <div className="pass-route">
          <div className="pass-port"><span className="pass-city">{sailing.departure}</span><span className="pass-time">{sailing.departureTime}</span><span className="pass-date">{dayLabel(sailing.date)}</span></div>
          <div className="pass-arrow" aria-label="vers"><span /><Icon name="ferry" size={26} color="#252B6A" /><span /></div>
          <div className="pass-port pass-port--end"><span className="pass-city">{sailing.arrival}</span><span className="pass-time">{sailing.arrivalTime}</span><span className="pass-date">{dayLabel(sailing.date, nextDay)}</span></div>
        </div>
        <dl className="pass-facts">
          <div><dt>Navire</dt><dd>{sailing.vesselName}</dd></div>
          <div><dt>Titulaire</dt><dd>{reservation.holderName}</dd></div>
          <div><dt>Passagers</dt><dd>{plural(reservation.passengers.length, 'voyageur')}<small>{detail}</small></dd></div>
          {reservation.vehicle && <div><dt>Véhicule</dt><dd>{reservation.vehicle.label.replace(/^Voiture · /, '')}{reservation.vehicle.plate && <small>{reservation.vehicle.plate}</small>}</dd></div>}
          <div><dt>{reservation.cabinCount > 1 || cabins.length > 1 ? 'Cabines' : 'Cabine'}</dt><dd>{cabinText}{reservation.accessible && <small className="pass-pmr"><Icon name="access" size={14} color="#0A74DA" /> Accès PMR</small>}</dd></div>
        </dl>
        <ul className="pass-people" aria-label="Voyageurs">{reservation.passengers.map((passenger, index) => <li key={`${passenger.name}-${index}`}>{passenger.name}{passenger.kind !== 'adult' && <em>{passenger.kind === 'child' ? ' · enfant' : ' · bébé'}</em>}</li>)}</ul>
      </div>
      <div className="pass-qr"><DecorativeQr seed={reservation.ref} /><span>Code présenté à l’embarquement</span></div>
    </div>
    <div className="pass-stub">
      <div><span>Embarquement</span><strong>{times.opens}</strong></div>
      <div><span>Fin d’embarquement</span><strong>{times.closes}</strong></div>
      <div className="pass-stub-where"><span>{reservation.vehicle ? 'Avec véhicule' : 'À pied'}</span><strong>Port de {sailing.departure}</strong></div>
    </div>
  </article>;
}

function CabinCard({ view }: { view: ReservationView }) {
  const trip = useTrip();
  const { openSelection } = useReservation();
  const [busy, setBusy] = useState(false);
  const [issue, setIssue] = useState('');
  const { reservation, cabins, role, group } = view;
  const captain = group?.members.find(member => member.captain);
  const missing = Math.max(0, reservation.cabinCount - cabins.length);
  const groupMissing = group ? group.members.reduce((sum, member) => sum + Math.max(0, member.cabinCount - member.cabinIds.length), 0) : missing;
  async function open() {
    setBusy(true); setIssue('');
    try { openSelection(await trip.loadSelection()); router.push('/cabins'); }
    catch (error) { setIssue(error instanceof Error ? error.message : 'Le plan est momentanément indisponible.'); }
    finally { setBusy(false); }
  }
  if (reservation.cabinCount === 0 && !(role === 'captain' && groupMissing)) return <section className="home-card cabin-card" aria-labelledby="cabin-title">
    <div className="card-head"><span className="card-icon card-icon--muted"><Icon name="bed" size={24} color="#5A6190" /></span><h2 id="cabin-title">Pas de cabine sur ce billet</h2></div>
    <p className="card-text">Votre traversée se fait en {reservation.vehicle ? 'passager avec véhicule' : 'passager à pied'}, sans cabine. Les salons et fauteuils restent accessibles à bord.</p>
  </section>;
  const choose = role !== 'member';
  return <section className="home-card cabin-card" aria-labelledby="cabin-title">
    {cabins.length ? <>
      <div className="card-head"><span className="card-icon"><Icon name="check" size={24} color="#252B6A" /></span><div><h2 id="cabin-title">{cabins.length > 1 ? 'Vos cabines' : 'Votre cabine'}</h2><p className="card-sub">Enregistrée{cabins.length > 1 ? 's' : ''} sur votre billet</p></div></div>
      <ul className="cabin-pills">{cabins.map(cabin => <CabinPill key={cabin.id} cabin={cabin} own={cabin.chosenByRef === reservation.ref} />)}</ul>
      {missing > 0 && <p className="card-note">Encore {plural(missing, 'cabine')} à choisir.</p>}
      <div className="card-actions">
        <button className="cf-link" onClick={() => void open()} disabled={busy}>{choose ? 'Modifier' : 'Voir sur le plan'}<Icon name="chevron" size={16} color="currentColor" /></button>
        <button className="cf-link" onClick={() => router.push(`/guidance?vers=cabin:${cabins[0]!.id}`)}>Plan du bateau<Icon name="chevron" size={16} color="currentColor" /></button>
      </div>
    </> : choose ? <>
      <div className="card-head"><span className="card-icon"><Icon name="bed" size={24} color="#252B6A" /></span><div><h2 id="cabin-title">{plural(group ? groupMissing : reservation.cabinCount, 'cabine')} à choisir</h2><p className="card-sub">{group ? 'Pour tout le groupe' : 'Comprise' + (reservation.cabinCount > 1 ? 's' : '') + ' dans votre billet'}</p></div></div>
      <p className="card-text">{!group && reservation.cabinTypes?.length ? <>Votre billet prévoit <strong>{describeCabinTypes(reservation.cabinTypes)}</strong>. Choisissez leurs numéros sur le plan du navire, pont par pont. Aucun paiement supplémentaire.</> : 'Explorez le navire en 3D ou sur le plan, pont par pont, et choisissez où vous dormirez. Aucun paiement supplémentaire.'}</p>
      {reservation.accessible && <div className="card-badge"><Icon name="access" size={18} color="#0A74DA" />Les cabines adaptées PMR sont mises en avant</div>}
      <button className="cf-btn cf-btn--big" onClick={() => void open()} disabled={busy}>{busy ? 'Ouverture du plan…' : 'Choisir mes cabines'}<Icon name="arrow" size={20} color="currentColor" /></button>
    </> : <>
      <div className="card-head"><span className="card-icon card-icon--group"><Icon name="people" size={24} color="#FFFFFF" /></span><div><h2 id="cabin-title">{plural(reservation.cabinCount, 'cabine')} en attente</h2><p className="card-sub">Voyage en groupe</p></div></div>
      <p className="card-text"><strong>{captain?.holderName ?? 'Le capitaine'}</strong>, qui vous a invité, choisit les cabines pour tout le groupe. Elles apparaîtront ici dès qu’elles seront enregistrées.</p>
      <button className="cf-btn cf-btn--ghost" onClick={() => void open()} disabled={busy}>Voir le plan du navire<Icon name="arrow" size={18} color="currentColor" /></button>
    </>}
    {!!issue && <p className="card-error" role="alert">{issue}</p>}
  </section>;
}

function CabinPill({ cabin, own }: { cabin: RecordedCabin; own: boolean }) {
  const info = catalog.find(item => item.id === cabin.id);
  return <li className="cabin-pill">
    <span className="cabin-pill-number">{cabin.id}</span>
    <span className="cabin-pill-meta">
      <strong>Pont {cabin.deck}</strong>
      <span>{info ? `${info.capacity} couchages` : ''}{cabin.window ? ' · hublot' : ''}{cabin.accessible ? ' · PMR' : ''}</span>
      {!own && <span className="cabin-pill-note">choisie par {cabin.chosenByName}</span>}
      {!!cabin.besideNames.length && <span className="cabin-pill-note cabin-pill-note--beside">à côté de {cabin.besideNames.join(', ')}</span>}
    </span>
    {cabin.accessible && <Icon name="access" size={20} color="#0A74DA" />}
  </li>;
}

function GroupCard({ view }: { view: ReservationView }) {
  const trip = useTrip();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<'create' | 'join' | 'leave' | null>(null);
  const [issue, setIssue] = useState('');
  const [copied, setCopied] = useState(false);
  const { group, role, reservation } = view;
  async function run(kind: 'create' | 'join' | 'leave', action: () => Promise<unknown>) {
    setBusy(kind); setIssue('');
    try { await action(); setCode(''); } catch (error) { setIssue(error instanceof Error ? error.message : 'Action impossible.'); } finally { setBusy(null); }
  }
  async function copy() {
    if (!group) return;
    try { await navigator.clipboard.writeText(group.code); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { setIssue('Copie impossible : notez le code ' + group.code + '.'); }
  }
  return <section className="home-card group-card" aria-labelledby="group-title">
    <div className="card-head"><span className="card-icon card-icon--group"><Icon name="people" size={24} color="#FFFFFF" /></span><div><h2 id="group-title">Voyager ensemble</h2><p className="card-sub">{group ? `${group.members.length} / ${maxGroupMembers} billets réunis` : `Jusqu’à ${maxGroupMembers} billets de la même traversée`}</p></div></div>
    {!group ? <>
      <p className="card-text">Invitez vos proches à partager le même coin du navire. <strong>Celui qui invite choisit les cabines</strong> pour tout le groupe ; elles sont ensuite réparties automatiquement entre les billets.</p>
      <button className="cf-btn cf-btn--ghost" disabled={!!busy} onClick={() => void run('create', trip.createGroup)}>{busy === 'create' ? 'Création…' : 'Créer un groupe'}<Icon name="plus" size={18} color="currentColor" /></button>
      <div className="group-or"><span>ou rejoignez un groupe</span></div>
      <form className="group-join" onSubmit={event => { event.preventDefault(); if (code.trim()) void run('join', () => trip.joinGroup(code)); }}>
        <label htmlFor="group-code" className="sr-only">Code du groupe</label>
        <input id="group-code" value={code} onChange={event => setCode(event.target.value.toUpperCase())} placeholder="MER-4821" autoComplete="off" autoCapitalize="characters" maxLength={12} inputMode="text" />
        <button className="cf-btn" type="submit" disabled={!code.trim() || !!busy}>{busy === 'join' ? '…' : 'Rejoindre'}</button>
      </form>
    </> : <>
      <div className="group-code">
        <div><span>Code du groupe</span><strong>{group.code}</strong></div>
        <button className="cf-btn cf-btn--ghost cf-btn--small" onClick={() => void copy()} aria-live="polite">{copied ? 'Copié !' : 'Copier'}<Icon name={copied ? 'check' : 'ticket'} size={16} color="currentColor" /></button>
      </div>
      <p className="card-text">{role === 'captain' ? 'Partagez ce code : vos proches le saisissent depuis leur billet. Vous choisissez ensuite les cabines pour tout le monde.' : 'Le capitaine du groupe choisit les cabines pour tous les billets.'}</p>
      <ul className="group-members">{group.members.map(member => <li key={member.ref}>
        <span className="group-avatar" aria-hidden="true">{member.initials}</span>
        <span className="group-member">
          <strong>{member.ref === reservation.ref ? `${member.holderName} (vous)` : member.holderName}</strong>
          <span>{plural(member.passengerCount, 'voyageur')} · {member.cabinCount ? plural(member.cabinCount, 'cabine') : 'sans cabine'}{member.cabinIds.length ? ` · ${member.cabinIds.join(', ')}` : ''}</span>
        </span>
        <span className={`group-role ${member.captain ? 'group-role--captain' : ''}`}>{member.captain ? 'Capitaine' : 'Invité'}</span>
      </li>)}
      {Array.from({ length: maxGroupMembers - group.members.length }, (_, index) => <li key={`free-${index}`} className="group-free"><span className="group-avatar group-avatar--free" aria-hidden="true">+</span><span className="group-member"><span>Place libre</span></span></li>)}
      </ul>
      <button className="cf-link cf-link--quiet" disabled={!!busy} onClick={() => void run('leave', trip.leaveGroup)}>{role === 'captain' ? 'Dissoudre le groupe' : 'Quitter le groupe'}</button>
    </>}
    {!!issue && <p className="card-error" role="alert">{issue}</p>}
  </section>;
}

function DemoSwitcher() {
  const trip = useTrip();
  const [busy, setBusy] = useState(false);
  const options = trip.demoReservations.some(item => item.ref === trip.ref) ? trip.demoReservations : [...trip.demoReservations, { ref: trip.ref, label: trip.ref }];
  return <details className="home-demo">
    <summary>Démonstration · changer de dossier</summary>
    <div className="home-demo-body">
      <label htmlFor="demo-ref">Dossier affiché</label>
      <select id="demo-ref" value={trip.ref} onChange={event => trip.setRef(event.target.value)}>
        {options.map(item => <option key={item.ref} value={item.ref}>{item.ref} — {item.label}</option>)}
      </select>
      <button className="cf-link cf-link--quiet" disabled={busy} onClick={async () => { setBusy(true); try { await trip.resetDemo(); } finally { setBusy(false); } }}>{busy ? 'Réinitialisation…' : 'Réinitialiser les dossiers de démonstration'}</button>
      <p>Données fictives. Sur le vrai site, le billet vient de la session du voyageur connecté.</p>
    </div>
  </details>;
}

/** QR purement décoratif : motif stable dérivé de la référence, sans contenu lisible. */
function DecorativeQr({ seed }: { seed: string }) {
  const cells = useMemo(() => {
    return decorativeBoardingCells(seed);
  }, [seed]);
  const eye = (x: number, y: number) => <g key={`${x}-${y}`}><rect x={x} y={y} width={7} height={7} fill="#252B6A" /><rect x={x + 1} y={y + 1} width={5} height={5} fill="#FFFFFF" /><rect x={x + 2} y={y + 2} width={3} height={3} fill="#252B6A" /></g>;
  return <svg viewBox="-1 -1 27 27" role="img" aria-label="Code d’embarquement décoratif" className="pass-qr-code">
    <rect x={-1} y={-1} width={27} height={27} fill="#FFFFFF" />
    {cells.map(([x, y]) => <rect key={`${x}:${y}`} x={x} y={y} width={1.02} height={1.02} fill="#252B6A" />)}
    {eye(0, 0)}{eye(18, 0)}{eye(0, 18)}
  </svg>;
}

