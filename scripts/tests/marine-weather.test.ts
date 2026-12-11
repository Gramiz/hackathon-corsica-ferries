import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crossingWindow, routeMidpoint, seaState, worstSky } from '../../apps/mobile/src/features/weather/marine-weather';

test('le picto retient le pire ciel de la traversée, sans inventer de soleil', () => {
  assert.equal(worstSky([{ code: 95 }, { code: 0 }, { code: 0 }])?.icon, 'storm');
  assert.equal(worstSky([{ code: 0 }, { code: 61 }, { code: 3 }])?.icon, 'rain');
  assert.equal(worstSky([{ code: null }, { code: 2 }])?.icon, 'cloudSun');
  assert.equal(worstSky([{ code: null }]), null);
});

test('fenêtre de nuit, point en mer et état de la mer', () => {
  assert.deepEqual(crossingWindow({ date: '2026-12-19', departureTime: '20:00', arrivalTime: '07:00' }), { start: '2026-12-19T20:00', end: '2026-12-20T07:00' });
  const [lat, lon] = routeMidpoint({ departure: 'Toulon', arrival: 'Bastia' });
  assert.ok(Math.abs(lat - 42.9) < 1e-6 && Math.abs(lon - 7.69) < 1e-6);
  assert.equal(seaState(2.16).label, 'Agitée');
});
