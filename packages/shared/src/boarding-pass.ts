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

/** Decorative demo motif only: no decodable ticket payload. */
export function decorativeBoardingCells(seed: string): [number, number][] {
    let hash = 2166136261; for (const char of seed) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
    const size = 25; const result: [number, number][] = [];
    const finder = (x: number, y: number) => [[0, 0], [size - 7, 0], [0, size - 7]].some(([fx, fy]) => x >= fx! - 1 && x <= fx! + 7 && y >= fy! - 1 && y <= fy! + 7);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      hash = Math.imul(hash ^ (x * 31 + y), 2246822519) >>> 0;
      if (!finder(x, y) && hash % 100 < 47) result.push([x, y]);
    }
    return result;
}
