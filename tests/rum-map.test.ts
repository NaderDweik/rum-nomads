import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLACES, TOURS, VIEW, inBox, minutesLabel, placeById, placesFor, roundMinutes } from '../src/features/rum-map/logic';
import { en, ar } from '../src/features/rum-map/strings';

const units = en.minutes;

test('every place has a name and a description in both languages', () => {
  for (const p of PLACES) {
    assert.ok(en.names[p.id], `no English name for ${p.id}`);
    assert.ok(ar.names[p.id], `no Arabic name for ${p.id}`);
    assert.ok(en.desc[p.id] && ar.desc[p.id], `no description for ${p.id}`);
  }
  assert.equal(new Set(PLACES.map((p) => p.id)).size, PLACES.length, 'place ids are unique');
});

test('places on the drawing sit inside the box, and no two share a spot', () => {
  for (const p of PLACES.filter((x) => !x.off)) assert.ok(inBox(p), `${p.id} is off the drawing`);
  const spots = PLACES.filter((x) => !x.off).map((p) => `${p.x},${p.y}`);
  assert.equal(new Set(spots).size, spots.length);
  assert.equal(inBox({ ...PLACES[0], x: VIEW.w + 1 }), false);
});

test('distances grow with the drive, and the village is the zero point', () => {
  assert.equal(placeById('village')?.km, 0);
  assert.equal(placeById('village')?.min, 0);
  for (const p of PLACES.filter((x) => x.id !== 'village')) {
    assert.ok(p.km > 0 && p.min > 0, `${p.id} needs a distance`);
    assert.ok(p.min >= p.km / 2, `${p.id}: drive time looks too short for its distance`);
  }
  assert.ok(placeById('aqaba')!.km > placeById('burdah')!.km, 'Aqaba is further than any place in the reserve');
});

test('every tour has at least one place it visits, and only known tours are named', () => {
  for (const t of TOURS) assert.ok(placesFor(t).length > 0, `no place for ${t}`);
  for (const p of PLACES) for (const t of p.tours) assert.ok(TOURS.includes(t), `${p.id} names unknown tour ${t}`);
});

test('a tour filter shows only its places, and "all" shows every place', () => {
  assert.equal(placesFor('all').length, PLACES.length);
  assert.deepEqual(placesFor('camel').map((p) => p.id).sort(), ['camp', 'dunes']);
  assert.ok(placesFor('jeep').every((p) => p.tours.includes('jeep')));
  assert.ok(!placesFor('jeep').some((p) => p.off), 'towns off the map are only under all');
});

test('the mountain peak is not offered as a tour stop, so no one expects a jeep there', () => {
  assert.deepEqual(placeById('dami')?.tours, []);
  assert.ok(en.noTours.length > 0);
});

test('minutes are rounded to five, so rough times do not look exact', () => {
  assert.equal(roundMinutes(23), 25);
  assert.equal(roundMinutes(22), 20);
  assert.equal(roundMinutes(0), 0);
  assert.equal(minutesLabel(25, units), '25 min');
  assert.equal(minutesLabel(70, units), '1 h 10 min');
  assert.equal(minutesLabel(120, units), '2 h');
  assert.equal(minutesLabel(268, units), '4 h 30 min');
});
