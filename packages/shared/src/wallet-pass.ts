import { arrivalDayOffset, boardingDayLabel, demoBoardingWindow } from './boarding-pass';
import type { ReservationView } from './reservation';

export interface WalletField { key: string; label: string; value: string; textAlignment?: 'PKTextAlignmentRight'; }
export interface WalletPassContent {
  serialNumber: string;
  description: string;
  /** Début d'embarquement : l'iPhone peut alors proposer la carte sur l'écran verrouillé. */
  relevantDate: string;
  barcodeMessage: string;
  headerFields: WalletField[];
  primaryFields: WalletField[];
  auxiliaryFields: WalletField[];
  secondaryFields: WalletField[];
  backFields: WalletField[];
}

/** Heure des ports (Europe/Paris, heure d'été comprise) en date ISO avec décalage. */
function portInstant(date: string, time: string, dayOffset = 0) {
  const day = new Date(`${date}T12:00:00Z`);
  day.setUTCDate(day.getUTCDate() + dayOffset);
  const zone = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Paris', timeZoneName: 'longOffset' })
    .formatToParts(day).find(part => part.type === 'timeZoneName')!.value;
  return `${day.toISOString().slice(0, 10)}T${time}:00${zone.replace('GMT', '') || '+00:00'}`;
}
const plural = (count: number, label: string) => `${count} ${label}${count > 1 ? 's' : ''}`;

/** Les mêmes informations que la carte d'embarquement de l'app, rangées en champs Apple Wallet. */
export function walletPassContent({ reservation, sailing, cabins }: ReservationView): WalletPassContent {
  const times = demoBoardingWindow(sailing);
  const cabinText = reservation.cabinCount === 0 ? 'Sans' : cabins.length ? cabins.map(cabin => cabin.id).join(' · ') : 'À choisir';
  const { vehicle } = reservation;
  return {
    serialNumber: `${reservation.ref}:${sailing.id}`,
    description: `Carte d’embarquement ${sailing.departure} – ${sailing.arrival}`,
    relevantDate: portInstant(sailing.date, times.opens, times.opensDayOffset),
    barcodeMessage: reservation.ref,
    headerFields: [{ key: 'date', label: 'Départ le', value: boardingDayLabel(sailing.date) }],
    primaryFields: [
      { key: 'from', label: `Départ ${sailing.departureTime}`, value: sailing.departure },
      { key: 'to', label: `Arrivée ${sailing.arrivalTime}`, value: sailing.arrival },
    ],
    auxiliaryFields: [
      { key: 'closes', label: 'Embarquer avant', value: times.closes },
      { key: 'vessel', label: 'Navire', value: sailing.vesselName },
      { key: 'cabins', label: reservation.cabinCount > 1 ? 'Cabines' : 'Cabine', value: cabinText },
    ],
    secondaryFields: [
      { key: 'holder', label: 'Titulaire', value: reservation.holderName },
      { key: 'passengers', label: 'Passagers', value: String(reservation.passengers.length) },
      { key: 'vehicle', label: 'Véhicule', value: vehicle ? vehicle.plate ?? vehicle.label : 'À pied' },
    ],
    backFields: [
      { key: 'ref', label: 'Référence', value: reservation.ref },
      { key: 'opens', label: 'Début d’embarquement', value: `${times.opens} · ${boardingDayLabel(sailing.date, times.opensDayOffset)}` },
      { key: 'arrival', label: 'Arrivée prévue', value: `${sailing.arrivalTime} · ${boardingDayLabel(sailing.date, arrivalDayOffset(sailing))}` },
      { key: 'names', label: plural(reservation.passengers.length, 'voyageur'), value: reservation.passengers.map(person => person.name).join('\n') },
      ...(vehicle ? [{ key: 'car', label: 'Véhicule', value: [vehicle.label, vehicle.plate].filter(Boolean).join('\n') }] : []),
      { key: 'demo', label: 'Démonstration', value: 'Carte de démonstration, sans valeur de transport. Horaires indicatifs. Elle ne se met pas à jour en cas de retard.' },
    ],
  };
}
