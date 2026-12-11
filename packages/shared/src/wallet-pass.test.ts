import { test } from 'node:test';
import assert from 'node:assert/strict';
import { walletPassContent } from './wallet-pass';
import type { ReservationView } from './reservation';

const view = (changes: { date?: string; departureTime?: string; vehicle?: boolean; cabins?: string[] } = {}) => ({
  reservation: {
    ref: 'DEMO-FAMILLE-001', holderName: 'Mathieu Rossi', cabinCount: 2, passengers: [{ name: 'Mathieu Rossi', kind: 'adult' }, { name: 'Léa Rossi', kind: 'child' }],
    vehicle: changes.vehicle === false ? null : { type: 'car', label: 'Voiture · Peugeot 5008', plate: 'GA-482-TC' },
  },
  sailing: { id: 'demo:s', departure: 'Toulon', arrival: 'Bastia', date: changes.date ?? '2026-12-19', departureTime: changes.departureTime ?? '20:00', arrivalTime: '07:00', vesselName: 'Mega Serena' },
  cabins: (changes.cabins ?? []).map(id => ({ id })),
}) as unknown as ReservationView;
const value = (fields: { key: string; value: string }[], key: string) => fields.find(field => field.key === key)?.value;

test('carte Wallet : trajet, horaires, cabines, véhicule et QR du billet', () => {
  const pass = walletPassContent(view({ cabins: ['6101', '6103'] }));
  assert.deepEqual(pass.primaryFields.map(field => field.value), ['Toulon', 'Bastia']);
  assert.equal(value(pass.auxiliaryFields, 'closes'), '19:15');
  assert.equal(value(pass.auxiliaryFields, 'cabins'), '6101 · 6103');
  assert.equal(value(pass.secondaryFields, 'vehicle'), 'GA-482-TC');
  assert.equal(pass.barcodeMessage, 'DEMO-FAMILLE-001');
  assert.equal(pass.relevantDate, '2026-12-19T18:30:00+01:00');
});
test('carte Wallet : à pied, cabines à choisir, heure d’été et embarquement la veille', () => {
  const pass = walletPassContent(view({ vehicle: false, date: '2026-07-10', departureTime: '00:30' }));
  assert.equal(value(pass.secondaryFields, 'vehicle'), 'À pied');
  assert.equal(value(pass.auxiliaryFields, 'cabins'), 'À choisir');
  assert.equal(value(pass.backFields, 'car'), undefined);
  assert.equal(pass.relevantDate, '2026-07-09T23:00:00+02:00');
});
