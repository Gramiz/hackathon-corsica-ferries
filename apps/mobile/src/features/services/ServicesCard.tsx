import React, { useEffect, useMemo, useState } from 'react';
import type { ReservationView } from '@corsica/shared';
import { useTrip } from '../../lib/trip-context';
import { Icon } from '../../components/Icon';
import { cleanServiceQuantities, euros, onboardServices, serviceCategories, servicesKey, serviceUnavailable, type OnboardService } from './catalog';
import './services.css';

type Quantities = Record<string, number>;
function readSaved(ref: string): Quantities {
  try { return cleanServiceQuantities(JSON.parse(localStorage.getItem(servicesKey(ref)) ?? '{}') as Quantities); } catch { return {}; }
}
const same = (a: Quantities, b: Quantities) => onboardServices.every(service => (a[service.id] ?? 0) === (b[service.id] ?? 0));

/** Carte « Services à bord » de l'accueil (web) : repas et wifi ajoutés au voyage (démonstration, sans paiement). */
export function ServicesCard({ view }: { view: ReservationView }) {
  const ref = view.reservation.ref;
  const { saveServices } = useTrip();
  const [busy, setBusy] = useState(false); const [issue, setIssue] = useState('');
  const serverKey = JSON.stringify(view.services ?? null);
  const [saved, setSaved] = useState<Quantities>({});
  const [quantities, setQuantities] = useState<Quantities>({});
  const [open, setOpen] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  useEffect(() => { setConfirmed(false); setOpen(null); }, [ref]);
  useEffect(() => {
    let active = true;
    const stored = view.services ?? readSaved(ref);
    setSaved(stored); setQuantities(stored); setIssue(''); setBusy(false);
    if (view.services == null && Object.keys(stored).length) {
      setBusy(true);
      void saveServices(stored, true).then(next => {
        if (!active) return;
        const synced = next.services ?? {};
        localStorage.setItem(servicesKey(ref), JSON.stringify(synced));
        setSaved(synced); setQuantities(synced);
      }).catch(error => { if (active) setIssue(error instanceof Error ? error.message : 'Synchronisation impossible. Réessayez.'); })
        .finally(() => { if (active) setBusy(false); });
    }
    return () => { active = false; };
  }, [ref, serverKey, saveServices]);

  const max = Math.max(1, view.reservation.passengers.length);
  const chosen = useMemo(() => onboardServices.filter(service => (quantities[service.id] ?? 0) > 0), [quantities]);
  const total = chosen.reduce((sum, service) => sum + service.priceCents * quantities[service.id]!, 0);
  const changed = !same(quantities, saved);
  const hasSaved = onboardServices.some(service => (saved[service.id] ?? 0) > 0);
  const toggle = (id: string) => setOpen(current => current === id ? null : id);

  function change(service: OnboardService, delta: number) {
    setConfirmed(false);
    setQuantities(previous => ({ ...previous, [service.id]: Math.min(max, Math.max(0, (previous[service.id] ?? 0) + delta)) }));
  }
  async function save() {
    setBusy(true); setIssue('');
    try {
      const clean = cleanServiceQuantities(quantities);
      const next = await saveServices(clean);
      const synced = next.services ?? clean;
      try { localStorage.setItem(servicesKey(ref), JSON.stringify(synced)); } catch { /* Server remains the source of truth. */ }
      setSaved(synced); setQuantities(synced); setConfirmed(true);
    } catch (error) { setIssue(error instanceof Error ? error.message : 'Enregistrement impossible. Réessayez.'); }
    finally { setBusy(false); }
  }

  return <section className="home-card sv-card" aria-labelledby="services-title">
    <div className="card-head">
      <span className="card-icon"><Icon name="ticket" size={24} color="#252B6A" /></span>
      <div><h2 id="services-title">Services à bord</h2><p className="card-sub">Repas et wifi pendant la traversée</p></div>
    </div>
    <div className="sv-grid">
      {serviceCategories.map(category => <div key={category.id} className="sv-group" role="group" aria-labelledby={`sv-${category.id}`}>
        <div className="sv-head">
          <Icon name={category.icon} size={22} color="#252B6A" />
          <h3 id={`sv-${category.id}`}>{category.title}</h3>
          <InfoButton label={`À propos : ${category.title}`} open={open === category.id} onToggle={() => toggle(category.id)} />
        </div>
        {open === category.id && <p className="sv-info">{category.intro}</p>}
        <ul className="sv-list">{onboardServices.filter(service => service.category === category.id).map(service => {
          const blocked = serviceUnavailable(service, view.reservation);
          const count = quantities[service.id] ?? 0;
          return <li key={service.id} className={`sv-item ${blocked ? 'is-blocked' : ''} ${count ? 'is-chosen' : ''}`}>
            <div className="sv-item-text">
              <div className="sv-name">{service.name}{!blocked && <InfoButton label={`Détails : ${service.name}`} open={open === service.id} onToggle={() => toggle(service.id)} />}</div>
              {blocked ? <p className="sv-blocked">{blocked}</p>
                : <p className="sv-price">{euros(service.priceCents)}{service.onboardCents && <span> (au lieu de {euros(service.onboardCents)} à bord)</span>}</p>}
              {open === service.id && <p className="sv-info">{service.description}</p>}
            </div>
            <div className="sv-stepper" role="group" aria-label={`Quantité : ${service.name}`}>
              <button aria-label="Retirer un" disabled={busy || count === 0} onClick={() => change(service, -1)}><Icon name="minus" size={14} color="currentColor" /></button>
              <output aria-live="polite">{count}</output>
              <button aria-label="Ajouter un" disabled={busy || !!blocked || count >= max} onClick={() => change(service, 1)}><Icon name="plus" size={14} color="currentColor" /></button>
            </div>
          </li>;
        })}</ul>
      </div>)}
    </div>
    <div className="sv-footer">
      <div className="sv-total">
        <span>{chosen.length ? chosen.map(service => `${quantities[service.id]} × ${service.name}`).join(' · ') : 'Aucun service choisi'}</span>
        <strong>{euros(total)}</strong>
      </div>
      {!!issue && <p className="sv-error" role="alert">{issue}</p>}
      {confirmed && <div className="sv-done" role="status"><Icon name="check" size={16} color="currentColor" />{chosen.length ? 'Ajouté à votre voyage.' : 'Services retirés de votre voyage.'}</div>}
      <button className="cf-btn" disabled={busy || (!changed && !issue)} onClick={() => void save()}>
        {busy ? 'Enregistrement…' : hasSaved ? (chosen.length ? 'Mettre à jour' : 'Retirer mes services') : 'Ajouter à mon voyage'}<Icon name="check" size={18} color="currentColor" />
      </button>
      <p className="sv-note">Démonstration, sans paiement · jusqu’à {max} par service ({max} voyageur{max > 1 ? 's' : ''}).</p>
    </div>
  </section>;
}

function InfoButton({ label, open, onToggle }: { label: string; open: boolean; onToggle: () => void }) {
  return <button className="sv-info-btn" aria-label={label} aria-expanded={open} onClick={onToggle}><Icon name="info" size={18} color="currentColor" /></button>;
}
