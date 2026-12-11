import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Sailing } from './journey';
import { voyageEventDate, voyageSchedule } from './voyage-schedule';

const night = { date: '2026-12-19', departure: 'Toulon', arrival: 'Bastia', departureTime: '20:00', arrivalTime: '07:00' } as Sailing;
const lines = (sailing: Sailing, cabin: boolean) => voyageSchedule(sailing, cabin).map(event => `${event.time} ${event.id}`);

test('traversée de nuit : programme dans l’ordre, du départ au lendemain', () => {
  assert.deepEqual(lines(night, true), ['18:30 boarding', '19:00 dining-open', '20:00 departure', '22:30 dining-close', '05:15 breakfast-open', '06:15 cabin-return', '06:30 breakfast-close', '07:00 arrival']);
  const arrival = voyageEventDate(night, voyageSchedule(night, true).at(-1)!);
  assert.equal(arrival.getDate(), 20); assert.equal(arrival.getHours(), 7);
});

test('traversée de jour sans cabine : ni petit-déjeuner ni restitution, restaurants fermés avant l’arrivée', () => {
  const day = { ...night, departureTime: '08:00', arrivalTime: '10:00' };
  assert.deepEqual(lines(day, false), ['06:30 boarding', '07:00 dining-open', '08:00 departure', '09:30 dining-close', '10:00 arrival']);
});
