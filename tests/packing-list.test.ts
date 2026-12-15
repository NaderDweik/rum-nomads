import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_NIGHTS,
  MAX_NIGHTS,
  buildList,
  cleanChecked,
  cleanTours,
  itemIds,
  parseNights,
  progress,
  seasonOf,
  setupFromTrip,
  type Need,
  type Setup,
} from '../src/features/packing-list/logic';
import { en, ar } from '../src/features/packing-list/strings';

const base: Setup = { season: 'summer', nights: 3, tours: [] };
const qty = (list: Need[], id: string) => list.find((n) => n.id === id)?.qty;
const has = (list: Need[], id: string) => list.some((n) => n.id === id);

test('season follows the calendar, with winter across the year end', () => {
  const seasons = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(seasonOf);
  assert.deepEqual(seasons, [
    'winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer',
    'autumn', 'autumn', 'autumn', 'winter',
  ]);
  assert.throws(() => seasonOf(0), RangeError);
  assert.throws(() => seasonOf(13), RangeError);
  assert.throws(() => seasonOf(2.5), RangeError);
});

test('nights accept whole numbers from 1 to 30 and reject everything else', () => {
  assert.equal(parseNights(1), 1);
  assert.equal(parseNights(' 30 '), 30);
  assert.equal(parseNights('7'), 7);
  for (const bad of [0, -1, 31, 2.5, NaN, '', '  ', 'abc', null, undefined, {}, [4], true]) {
    assert.equal(parseNights(bad), null, `should reject ${JSON.stringify(bad)}`);
  }
});

test('tours are kept in order, without repeats or unknown names', () => {
  assert.deepEqual(cleanTours(['balloon', 'jeep', 'jeep', 'hot-air', 42]), ['jeep', 'balloon']);
  assert.deepEqual(cleanTours('jeep'), []);
  assert.deepEqual(cleanTours(undefined), []);
});

test('saved ticks drop ids that no longer exist and duplicates', () => {
  const valid = itemIds();
  assert.deepEqual(cleanChecked(['hat', 'hat', 'gone', 7, 'passport'], valid), ['hat', 'passport']);
  assert.deepEqual(cleanChecked({ hat: true }, valid), []);
  assert.deepEqual(cleanChecked(null, valid), []);
});

test('clothes scale with nights: one per night plus a spare, capped', () => {
  assert.equal(qty(buildList({ ...base, nights: 1 }), 'tshirts'), 2);
  assert.equal(qty(buildList({ ...base, nights: 4 }), 'tshirts'), 5);
  assert.equal(qty(buildList({ ...base, nights: MAX_NIGHTS }), 'tshirts'), 8);
  assert.equal(qty(buildList({ ...base, nights: MAX_NIGHTS }), 'underwear'), 10);
  assert.equal(qty(buildList({ ...base, nights: 2 }), 'trousers'), 1);
  assert.equal(qty(buildList({ ...base, nights: 3 }), 'trousers'), 2);
});

test('nights outside 1 to 30 are clamped instead of producing nonsense', () => {
  assert.equal(qty(buildList({ ...base, nights: 0 }), 'tshirts'), 2);
  assert.equal(qty(buildList({ ...base, nights: 500 }), 'tshirts'), 8);
});

test('winter adds warm layers and summer does not', () => {
  const winter = buildList({ ...base, season: 'winter' });
  const summer = buildList(base);
  assert.ok(has(winter, 'warm-jacket') && has(winter, 'thermal') && has(winter, 'hat-gloves'));
  assert.ok(!has(summer, 'warm-jacket') && !has(summer, 'thermal'));
  assert.ok(has(summer, 'long-sleeve') && has(summer, 'cooling-towel'));
  assert.ok(!has(winter, 'long-sleeve'));
});

test('spring and autumn get a fleece, not the summer sun items', () => {
  for (const season of ['spring', 'autumn'] as const) {
    const list = buildList({ ...base, season });
    assert.ok(has(list, 'fleece'), season);
    assert.ok(!has(list, 'cooling-towel'), season);
  }
});

test('each tour adds only its own item, and none when no tour is booked', () => {
  const none = buildList(base);
  assert.ok(!has(none, 'scarf') && !has(none, 'closed-shoes') && !has(none, 'balloon-layer'));
  const all = buildList({ ...base, tours: ['jeep', 'camel', 'balloon'] });
  assert.ok(has(all, 'scarf') && has(all, 'closed-shoes') && has(all, 'balloon-layer'));
  const jeep = buildList({ ...base, tours: ['jeep'] });
  assert.ok(has(jeep, 'scarf'));
  assert.ok(!has(jeep, 'balloon-layer'));
});

test('the list has no duplicate items', () => {
  const ids = buildList({ season: 'winter', nights: 5, tours: ['jeep', 'camel', 'balloon'] }).map((n) => n.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('every item has a name in English and in Arabic', () => {
  for (const id of itemIds()) {
    assert.ok(en.items[id as keyof typeof en.items], `en missing ${id}`);
    assert.ok(ar.items[id as keyof typeof ar.items], `ar missing ${id}`);
  }
  assert.deepEqual(Object.keys(ar.items).sort(), Object.keys(en.items).sort());
});

test('trip defaults: total nights of all stays, and tours with a booking', () => {
  assert.deepEqual(setupFromTrip([{ nights: 2 }, { nights: 3 }], { jeep: 1, camel: 0, balloon: 2 }), {
    nights: 5,
    tours: ['jeep', 'balloon'],
  });
  assert.deepEqual(setupFromTrip([], {}), { nights: DEFAULT_NIGHTS, tours: [] });
  assert.equal(setupFromTrip([{ nights: 40 }], {}).nights, MAX_NIGHTS);
  assert.equal(setupFromTrip([{ nights: Number.NaN }], {}).nights, DEFAULT_NIGHTS);
});

test('progress counts only ticks that are on the current list', () => {
  const list = buildList({ ...base, tours: ['jeep'] });
  assert.deepEqual(progress(list, ['tshirts', 'scarf', 'not-on-list']), { done: 2, total: list.length });
  assert.deepEqual(progress([], ['hat']), { done: 0, total: 0 });
});
