// Météo marine de la traversée : prévisions Open-Meteo (gratuites, sans clé) au milieu de la route.
import type { Sailing } from '@corsica/shared';

const portCoords: Record<string, [number, number]> = {
  Toulon: [43.10, 5.93], Nice: [43.69, 7.29], Bastia: [42.70, 9.45], Ajaccio: [41.92, 8.74], 'L’Île-Rousse': [42.64, 8.94],
};

export interface WeatherHour {
  time: string; wave: number | null; waveDirection: number | null; period: number | null;
  wind: number | null; gusts: number | null; windDirection: number | null; air: number | null; sea: number | null; code: number | null;
}
export interface MarineForecast {
  /** true : heures de la traversée ; false : date hors prévisions, conditions actuelles en mer. */
  forCrossing: boolean;
  hours: WeatherHour[];
  /** Les prévisions s'arrêtent avant l'arrivée (traversée encore lointaine). */
  partial: boolean;
}

/** Point en mer, à mi-chemin entre les deux ports. */
export function routeMidpoint(sailing: Pick<Sailing, 'departure' | 'arrival'>): [number, number] {
  const from = portCoords[sailing.departure] ?? portCoords.Toulon!;
  const to = portCoords[sailing.arrival] ?? portCoords.Bastia!;
  return [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
}

/** Début et fin de la traversée en heure locale (« 2026-12-19T20:00 ») ; l'arrivée passe au lendemain si besoin. */
export function crossingWindow(sailing: Pick<Sailing, 'date' | 'departureTime' | 'arrivalTime'>) {
  const start = `${sailing.date}T${sailing.departureTime}`;
  const day = new Date(`${sailing.date}T12:00:00Z`);
  if (sailing.arrivalTime <= sailing.departureTime) day.setUTCDate(day.getUTCDate() + 1);
  return { start, end: `${day.toISOString().slice(0, 10)}T${sailing.arrivalTime}` };
}

export async function fetchMarineForecast(sailing: Sailing, signal?: AbortSignal): Promise<MarineForecast> {
  const [lat, lon] = routeMidpoint(sailing);
  const common = `latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&timezone=Europe%2FParis&forecast_days=16`;
  const [marine, weather] = await Promise.all([
    fetch(`https://marine-api.open-meteo.com/v1/marine?${common}&hourly=wave_height,wave_direction,wave_period,sea_surface_temperature`, { signal }),
    fetch(`https://api.open-meteo.com/v1/forecast?${common}&hourly=wind_speed_10m,wind_gusts_10m,wind_direction_10m,temperature_2m,weather_code&wind_speed_unit=kn`, { signal }),
  ]);
  if (!marine.ok || !weather.ok) throw new Error('Prévisions indisponibles');
  const marineData = await marine.json() as { utc_offset_seconds?: number; hourly: Record<string, (number | null)[]> & { time: string[] } };
  const m = marineData.hourly;
  const w = (await weather.json()).hourly as Record<string, (number | null)[]> & { time: string[] };
  const windAt = new Map(w.time.map((time, i) => [time, i]));
  const all: WeatherHour[] = m.time.map((time, i) => {
    const j = windAt.get(time);
    const at = (key: string) => (j === undefined ? null : w[key]?.[j] ?? null);
    return { time, wave: m.wave_height?.[i] ?? null, waveDirection: m.wave_direction?.[i] ?? null, period: m.wave_period?.[i] ?? null,
      sea: m.sea_surface_temperature?.[i] ?? null, wind: at('wind_speed_10m'), gusts: at('wind_gusts_10m'),
      windDirection: at('wind_direction_10m'), air: at('temperature_2m'), code: at('weather_code') };
  });
  const { start, end } = crossingWindow(sailing);
  const crossing = all.filter(hour => hour.time >= start.slice(0, 13) && hour.time <= end && hour.wave !== null);
  if (crossing.length >= 2) return { forCrossing: true, hours: crossing, partial: crossing[crossing.length - 1]!.time < end.slice(0, 13) };
  // Traversée trop lointaine (ou passée) : conditions des 12 prochaines heures.
  // Décalage fourni par l'API : le format de date de `toLocaleString` n'est pas garanti sur téléphone.
  const now = new Date(Date.now() + (marineData.utc_offset_seconds ?? 3600) * 1000).toISOString().slice(0, 13);
  const from = Math.max(0, all.findIndex(hour => hour.time.slice(0, 13) === now));
  return { forCrossing: false, hours: all.slice(from, from + 13).filter(hour => hour.wave !== null), partial: false };
}

/** État de la mer (échelle de Douglas) d'après la hauteur des vagues. */
export function seaState(wave: number) {
  if (wave < 0.1) return { label: 'Calme', level: 0 };
  if (wave < 0.5) return { label: 'Belle', level: 1 };
  if (wave < 1.25) return { label: 'Peu agitée', level: 2 };
  if (wave < 2.5) return { label: 'Agitée', level: 3 };
  if (wave < 4) return { label: 'Forte', level: 4 };
  if (wave < 6) return { label: 'Très forte', level: 5 };
  return { label: 'Grosse', level: 6 };
}
export function comfortAdvice(level: number) {
  if (level <= 1) return 'Traversée confortable : profitez des ponts extérieurs.';
  if (level === 2) return 'Léger roulis possible : rien qui gêne la plupart des voyageurs.';
  if (level === 3) return 'Mouvements sensibles : si vous êtes sujet au mal de mer, restez au centre du navire.';
  return 'Mer forte : restez à l’intérieur et suivez les consignes de l’équipage.';
}
/** Force Beaufort d'après le vent en nœuds. */
export function beaufort(knots: number) {
  const limits = [1, 4, 7, 11, 17, 22, 28, 34, 41, 48, 56, 64];
  const force = limits.findIndex(limit => knots < limit);
  return force === -1 ? 12 : force;
}
const directions = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
export const compassPoint = (degrees: number) => directions[Math.round(degrees / 45) % 8]!;
export function weatherKind(code: number | null): { icon: 'sun' | 'cloudSun' | 'cloud' | 'rain' | 'storm' | 'snow'; label: string } {
  if (code === null || code <= 1) return { icon: 'sun', label: 'Ciel dégagé' };
  if (code === 2) return { icon: 'cloudSun', label: 'Éclaircies' };
  if (code <= 48) return { icon: 'cloud', label: code >= 45 ? 'Brouillard' : 'Couvert' };
  if (code >= 95) return { icon: 'storm', label: 'Orages' };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { icon: 'snow', label: 'Neige' };
  return { icon: 'rain', label: 'Pluie' };
}
const skyRank = { sun: 0, cloudSun: 1, cloud: 2, rain: 3, snow: 4, storm: 5 } as const;
/** Ciel le plus défavorable de la période : un orage au départ ne doit pas disparaître derrière un midi calme. */
export function worstSky(hours: Pick<WeatherHour, 'code'>[]) {
  let worst: ReturnType<typeof weatherKind> | null = null;
  for (const { code } of hours) {
    if (code === null) continue;
    const kind = weatherKind(code);
    if (!worst || skyRank[kind.icon] > skyRank[worst.icon]) worst = kind;
  }
  return worst;
}
export const maxOf = (values: (number | null)[]) => values.reduce<number | null>((max, value) => value === null ? max : max === null ? value : Math.max(max, value), null);
