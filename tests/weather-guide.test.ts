import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { TripStay } from '../src/site/logic';
import type { TentId } from '../src/site/content';
import { CLIMATE, floodNote, frostNote, monthsOfStays, startMonth, wearFor, type Wear } from '../src/features/weather-guide/logic';

const stay = (from: string, to: string): TripStay => ({ id: `${from}-${to}`, tent: 'bedouin' as TentId, from, to, guests: 2, nights: 1, total: 95 });
const has = (m: number, w: Wear) => wearFor(m).includes(w);

test('the climate table covers every month with plausible values', () => {
  for (let m = 1; m <= 12; m++) {
    const c = CLIMATE[m];
    assert.ok(c, `missing month ${m}`);
    assert.ok(c.lo < c.hi, `night should be colder than day in month ${m}`);
    assert.ok(c.hi >= 5 && c.hi <= 45, `day high out of range in ${m}`);
    assert.ok(c.lo >= -5 && c.lo <= 30, `night low out of range in ${m}`);
    assert.ok(c.rainDays >= 0 && c.rainDays <= 31, `rain days out of range in ${m}`);
  }
  for (const m of [6, 7, 8]) assert.ok(CLIMATE[m].hi >= 30, `summer should be hot in ${m}`);
  assert.ok(CLIMATE[1].lo <= 3 && CLIMATE[2].lo <= 3, 'winter nights in the high desert are near freezing');
  assert.ok(CLIMATE[7].lo >= 15, 'summer nights stay mild');
});

test('summer packing is sun, water and light cover, with no warm layers', () => {
  assert.ok(has(7, 'sunHat') && has(7, 'sunscreen') && has(7, 'water') && has(7, 'lightLong'));
  assert.ok(!has(7, 'fleece') && !has(7, 'warmJacket') && !has(7, 'warmHat'));
});

test('winter packing adds warm layers, and rain gear when it rains', () => {
  assert.ok(has(1, 'fleece') && has(1, 'warmJacket') && has(1, 'warmHat'));
  assert.ok(has(1, 'waterproof'));
  assert.ok(!has(1, 'sunHat'), 'a sun hat is not needed in January');
});

test('spring adds a dust scarf and wind gear; a calm dry month adds neither', () => {
  assert.ok(has(4, 'dustScarf') && has(4, 'windproof'));
  assert.ok(!has(10, 'dustScarf') && !has(10, 'windproof') && !has(10, 'waterproof'));
  assert.ok(has(10, 'sturdyShoes'), 'sturdy shoes are always needed');
});

test('an unknown month gives no advice rather than a guess', () => {
  assert.deepEqual(wearFor(0), []);
  assert.deepEqual(wearFor(13), []);
});

test('flash-flood advice shows in every month with rain, and frost advice in the coldest months', () => {
  assert.equal(floodNote(1), true);
  assert.equal(floodNote(12), true);
  assert.equal(floodNote(7), false);
  assert.equal(frostNote(1), true);
  assert.equal(frostNote(12), true);
  assert.equal(frostNote(4), false);
  assert.equal(frostNote(99), false);
  assert.equal(floodNote(99), false);
});

test('a stay counts every month it touches, from check-in to the night before check-out', () => {
  assert.deepEqual(monthsOfStays([stay('2027-12-30', '2028-01-02')]), [12, 1], 'months stay in the order the stay meets them');
  assert.deepEqual(monthsOfStays([stay('2027-02-27', '2027-03-02')]), [2, 3]);
  assert.deepEqual(monthsOfStays([stay('2027-03-05', '2027-03-05')]), [], 'a zero-night stay touches no month');
  assert.deepEqual(monthsOfStays([stay('2027-06-10', '2027-06-08')]), [], 'check-out before check-in is ignored');
  assert.deepEqual(monthsOfStays([stay('garbage', '2027-06-08')]), []);
  assert.deepEqual(monthsOfStays([]), []);
});

test('the page opens on the first stay month, or on this month without stays', () => {
  assert.equal(startMonth([stay('2027-09-03', '2027-09-05')], '2026-12-15'), 9);
  assert.equal(startMonth([stay('2027-12-30', '2028-01-02')], '2026-12-15'), 12, 'a stay that starts in December opens on December');
  assert.equal(startMonth([], '2026-12-15'), 12);
  assert.equal(startMonth([], 'not a date'), 1);
});
