import type { Sailing } from './journey';

const minutes = (time: string) => { const [hours, mins] = time.split(':').map(Number); return hours! * 60 + mins!; };
const clock = (total: number) => {
  const normal = ((total % 1440) + 1440) % 1440;
  return `${String(Math.floor(normal / 60)).padStart(2, '0')}:${String(normal % 60).padStart(2, '0')}`;
};

/** Local sailing dates are calendar dates, independent of the phone's timezone. */
export function boardingDayLabel(date: string, offset = 0) {
  const value = new Date(`${date}T12:00:00Z`);
  value.setUTCDate(value.getUTCDate() + offset);
  return value.toLocaleDateString('fr-FR', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' });
}
/** Demo sailings in the catalogue last less than 24 hours. */
export const arrivalDayOffset = (sailing: Sailing) => minutes(sailing.arrivalTime) < minutes(sailing.departureTime) ? 1 : 0;

/** Indicative demo window, shared with the web; not a carrier boarding policy. */
export function demoBoardingWindow(sailing: Sailing) {
  const departure = minutes(sailing.departureTime);
  return {
    opens: clock(departure - 90), closes: clock(departure - 45),
    opensDayOffset: Math.floor((departure - 90) / 1440),
    closesDayOffset: Math.floor((departure - 45) / 1440),
  };
}
