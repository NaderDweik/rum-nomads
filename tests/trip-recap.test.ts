import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DARK_SCORE, hasData, recapFor, sampleRecap, yearOptions } from '../src/features/trip-recap/logic';
import { darkScore, moonFor, nightsList, type TripStay } from '../src/site/logic';

const NONE = { jeep: 0, camel: 0, balloon: 0 };
const stay = (over: Partial<TripStay>): TripStay => ({ id: 'a', tent: 'dome', from: '2027-01-04', to: '2027-01-06', guests: 2, nights: 2, total: 200, ...over });

test('the recap offers this year and the one before, newest first', () => {
  assert.deepEqual(yearOptions('2026-12-15'), [2026, 2025]);
  assert.deepEqual(yearOptions('2027-01-02'), [2027, 2026]);
});

test('nights count only the stays that check in during the chosen year', () => {
  const stays = [stay({ from: '2027-01-04', to: '2027-01-06', nights: 2 }), stay({ id: 'b', from: '2026-12-28', to: '2026-12-31', nights: 3 })];
  assert.equal(recapFor(stays, NONE, 2027).nights, 2);
  assert.equal(recapFor(stays, NONE, 2026).nights, 3);
  assert.equal(recapFor(stays, NONE, 2025).nights, 0);
});

test('dark-sky nights are the nights whose moon is dim, counted night by night', () => {
  const from = '2027-01-04';
  const to = '2027-01-10';
  const r = recapFor([stay({ from, to, nights: 6 })], NONE, 2027);
  const manual = nightsList(from, to).filter((d) => darkScore(moonFor(d).illum) >= DARK_SCORE).length;
  assert.equal(r.darkNights, manual);
  assert.ok(r.darkNights <= r.nights, 'never more dark nights than nights');
});

test('dune rides are the jeep and camel tours, and only count with a stay in that year', () => {
  const addons = { jeep: 2, camel: 1, balloon: 4 };
  assert.equal(recapFor([stay({})], addons, 2027).duneRides, 3, 'balloon rides are not dunes');
  assert.equal(recapFor([stay({ from: '2026-03-01', to: '2026-03-02', nights: 1 })], addons, 2027).duneRides, 0);
});

test('nothing saved for the year means no real data, and the sample is marked as one', () => {
  const r = recapFor([], NONE, 2027);
  assert.equal(hasData(r), false);
  const s = sampleRecap(2027);
  assert.equal(s.sample, true);
  assert.equal(hasData(s), false, 'a sample is never shown as real data');
});

test('a saved stay in the year is real data', () => {
  assert.equal(hasData(recapFor([stay({})], NONE, 2027)), true);
});

test('dune rides count once, in the year the trip starts, and only after it has started', () => {
  const addons = { jeep: 2, camel: 1, balloon: 0 };
  const stays = [stay({ from: '2026-12-28', to: '2026-12-30', nights: 2 }), stay({ id: 'b', from: '2027-01-04', to: '2027-01-06', nights: 2 })];
  assert.equal(recapFor(stays, addons, 2026).duneRides, 3);
  assert.equal(recapFor(stays, addons, 2027).duneRides, 0);
  assert.equal(recapFor(stays, addons, 2026, '2026-12-20').duneRides, 0, 'not yet started');
});

test('nights that have not happened yet are not counted', () => {
  const stays = [stay({ from: '2027-01-04', to: '2027-01-08', nights: 4 })];
  assert.equal(recapFor(stays, NONE, 2027, '2027-01-06').nights, 2);
  assert.equal(recapFor(stays, NONE, 2027, '2027-01-04').nights, 0);
  assert.equal(recapFor(stays, NONE, 2027, '2027-02-01').nights, 4);
});
