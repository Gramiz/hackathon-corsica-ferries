import { arrivalDayOffset, demoBoardingWindow } from './boarding-pass';
import type { Sailing } from './journey';

const minutes = (time: string) => { const [hours, mins] = time.split(':').map(Number); return hours! * 60 + mins!; };
const clock = (total: number) => `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;

export interface VoyageEvent {
  id: 'boarding' | 'dining-open' | 'departure' | 'dining-close' | 'breakfast-open' | 'cabin-return' | 'breakfast-close' | 'arrival';
  title: string; detail?: string; time: string;
  /** Minutes depuis 00:00 le jour du départ (au-delà de 1440 : le lendemain). */
  at: number;
}

/**
 * Programme prévisionnel d'une traversée. Seuls le départ et l'arrivée viennent du billet :
 * les horaires du bord (restaurants, cabines) sont des valeurs de démonstration calées dessus.
 */
export function voyageSchedule(sailing: Sailing, hasCabin: boolean): VoyageEvent[] {
  const departure = minutes(sailing.departureTime);
  const overnight = arrivalDayOffset(sailing);
  const arrival = minutes(sailing.arrivalTime) + overnight * 1440;
  const event = (id: VoyageEvent['id'], at: number, title: string, detail?: string): VoyageEvent => ({ id, at, time: clock(at), title, ...(detail ? { detail } : {}) });
  return [
    event('boarding', departure - 90, 'Embarquement', `Fin à ${demoBoardingWindow(sailing).closes}`),
    event('dining-open', departure - 60, 'Ouverture des restaurants'),
    event('departure', departure, `Départ de ${sailing.departure}`),
    event('dining-close', Math.min(departure + 150, arrival - 30), 'Fermeture des restaurants'),
    ...(overnight ? [event('breakfast-open', arrival - 105, 'Ouverture du petit-déjeuner'), event('breakfast-close', arrival - 30, 'Fermeture du petit-déjeuner')] : []),
    ...(hasCabin ? [event('cabin-return', arrival - 45, 'Restitution des cabines', 'Libérez votre cabine')] : []),
    event('arrival', arrival, `Arrivée à ${sailing.arrival}`),
  ].sort((a, b) => a.at - b.at);
}

/** Instant d'un événement à l'heure du téléphone (les traversées du catalogue sont en heure française). */
export const voyageEventDate = (sailing: Sailing, event: VoyageEvent) => new Date(new Date(`${sailing.date}T00:00:00`).getTime() + event.at * 60_000);
