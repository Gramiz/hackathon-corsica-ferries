import assert from 'node:assert/strict';
import { test } from 'node:test';
import { arrivalDayOffset, boardingDayLabel, demoBoardingWindow } from './boarding-pass';
import { defaultSearch, demoSailings } from './journey';

test('overnight arrival rolls into the next month and year', () => {
  const sailing = { ...demoSailings(defaultSearch())[0]!, date: '2026-12-31', departureTime: '20:00', arrivalTime: '07:00' };
  assert.equal(arrivalDayOffset(sailing), 1);
  assert.match(boardingDayLabel(sailing.date, arrivalDayOffset(sailing)), /1 janv/);
  assert.match(boardingDayLabel(sailing.date), /31 déc/);
  assert.equal(arrivalDayOffset({ ...sailing, departureTime: '08:00', arrivalTime: '14:00' }), 0);
});

test('demo boarding before midnight retains the previous calendar date', () => {
  const sailing = { ...demoSailings(defaultSearch())[0]!, departureTime: '00:30' };
  assert.deepEqual(demoBoardingWindow(sailing), { opens: '23:00', closes: '23:45', opensDayOffset: -1, closesDayOffset: -1 });
  assert.match(boardingDayLabel('2027-01-01', -1), /31 déc/);
});
