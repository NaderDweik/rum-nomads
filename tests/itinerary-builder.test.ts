import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { TripStay } from '../src/site/logic';
import {
  MAX_ITEMS,
  buildIcs,
  cleanItems,
  driveMinutes,
  endOf,
  fmtTime,
  makeItem,
  parseTime,
  validDay,
  stayItems,
  tourLeft,
  travelNote,
  type Draft,
  type Item,
} from '../src/features/itinerary-builder/logic';

const TODAY = '2027-03-10';
const none = { jeep: 0, camel: 0, balloon: 0 };
const draft = (over: Partial<Draft> = {}): Draft => ({ what: 'custom', title: 'Tea at the dunes', day: '2027-03-11', time: '09:00', minutes: 60, place: 'camp', ...over });
const item = (over: Partial<Item> = {}): Item => ({ id: 'a', day: '2027-03-11', start: 540, minutes: 60, place: 'camp', kind: 'custom', title: 'X', ref: '', ...over });

test('times read as HH:MM only, within the clock', () => {
  assert.equal(parseTime('09:30'), 570);
  assert.equal(parseTime('23:59'), 1439);
  assert.equal(parseTime('00:00'), 0);
  assert.equal(parseTime('24:00'), null);
  assert.equal(parseTime('09:60'), null);
  assert.equal(parseTime('9:30'), null);
  assert.equal(parseTime('9:30 am'), null);
  assert.equal(parseTime(''), null);
  assert.equal(fmtTime(570), '09:30');
  assert.equal(fmtTime(1439), '23:59');
});

test('drive minutes are symmetric, zero inside one place', () => {
  assert.equal(driveMinutes('camp', 'camp'), 0);
  assert.equal(driveMinutes('camp', 'desert'), driveMinutes('desert', 'camp'));
  assert.equal(driveMinutes('village', 'desert'), driveMinutes('desert', 'village'));
  assert.ok(driveMinutes('camp', 'village') > 0);
});

test('a plan that starts before the last one ends is an overlap, with the minutes it clashes by', () => {
  const a = item({ id: 'a', start: 540, minutes: 120 });
  const b = item({ id: 'b', start: 600, minutes: 60 });
  assert.deepEqual(travelNote(a, b), { reason: 'overlap', minutes: 60 });
});

test('a change of place needs drive time in the gap, and says how short the gap is', () => {
  const a = item({ id: 'a', start: 540, minutes: 60, place: 'camp' });
  const tight = item({ id: 'b', start: 600, minutes: 60, place: 'village' });
  assert.deepEqual(travelNote(a, tight), { reason: 'travel', minutes: 20 });
  const enough = item({ id: 'c', start: 620, minutes: 60, place: 'village' });
  assert.equal(travelNote(a, enough), null);
  const same = item({ id: 'd', start: 600, minutes: 60, place: 'camp' });
  assert.equal(travelNote(a, same), null);
});

test('no travel note across days', () => {
  const a = item({ day: '2027-03-11', start: 1380, minutes: 120, place: 'camp' });
  const b = item({ id: 'b', day: '2027-03-12', start: 0, minutes: 60, place: 'village' });
  assert.equal(travelNote(a, b), null);
});

test('an end time after midnight moves to the next day', () => {
  assert.deepEqual(endOf('2027-03-31', 1380, 180), { day: '2027-04-01', minutes: 120 });
  assert.deepEqual(endOf('2027-12-31', 1380, 120), { day: '2028-01-01', minutes: 60 });
});

test('a valid tour plan is made from the trip, with its own place and length', () => {
  const r = makeItem(draft({ what: 'jeep', title: '', time: '08:00', minutes: 240, place: 'camp' }), { today: TODAY, stored: [], addons: { ...none, jeep: 1 }, id: 'x' });
  assert.ok('item' in r);
  assert.equal(r.item.kind, 'tour');
  assert.equal(r.item.ref, 'jeep');
  assert.equal(r.item.start, 480);
});

test('a tour cannot be planned more times than the visitor booked', () => {
  const addons = { ...none, camel: 2 };
  const stored = [
    item({ id: 'c1', kind: 'tour', ref: 'camel', title: '' }),
    item({ id: 'c2', kind: 'tour', ref: 'camel', title: '', start: 900 }),
  ];
  assert.equal(tourLeft(stored, addons, 'camel'), 0);
  assert.deepEqual(makeItem(draft({ what: 'camel', title: '', time: '17:00', minutes: 120, place: 'camp' }), { today: TODAY, stored, addons, id: 'y' }), { error: 'noneLeft' });
  assert.equal(tourLeft([], addons, 'camel'), 2);
});

test('a tour the visitor did not book is refused', () => {
  const r = makeItem(draft({ what: 'balloon', title: '', time: '05:00', minutes: 180, place: 'village' }), { today: TODAY, stored: [], addons: none, id: 'z' });
  assert.deepEqual(r, { error: 'noneLeft' });
});

test('a custom plan needs a name after the spaces are trimmed, and at most 60 characters', () => {
  const ctx = { today: TODAY, stored: [], addons: none, id: 'n' };
  assert.deepEqual(makeItem(draft({ title: '   ' }), ctx), { error: 'titleMissing' });
  assert.deepEqual(makeItem(draft({ title: 'a'.repeat(61) }), ctx), { error: 'titleLong' });
  const ok = makeItem(draft({ title: '  Lunch   at  camp ' }), ctx);
  assert.ok('item' in ok);
  assert.equal(ok.item.title, 'Lunch at camp');
});

test('dates, times, lengths and places are checked before anything is saved', () => {
  const ctx = { today: TODAY, stored: [], addons: none, id: 'd' };
  assert.deepEqual(makeItem(draft({ day: '' }), ctx), { error: 'dayMissing' });
  assert.deepEqual(makeItem(draft({ day: '2027-03-09' }), ctx), { error: 'dayPast' });
  assert.ok('item' in makeItem(draft({ day: TODAY }), ctx), 'today itself is allowed');
  assert.deepEqual(makeItem(draft({ time: '25:00' }), ctx), { error: 'timeMissing' });
  assert.deepEqual(makeItem(draft({ minutes: 14 }), ctx), { error: 'minutesRange' });
  assert.deepEqual(makeItem(draft({ minutes: 361 }), ctx), { error: 'minutesRange' });
  assert.deepEqual(makeItem(draft({ minutes: 1.5 }), ctx), { error: 'minutesRange' });
  assert.deepEqual(makeItem(draft({ place: 'beach' }), ctx), { error: 'placeMissing' });
});

test('the itinerary stops accepting plans at its limit', () => {
  const stored = Array.from({ length: MAX_ITEMS }, (_, i) => item({ id: `p${i}` }));
  assert.deepEqual(makeItem(draft(), { today: TODAY, stored, addons: none, id: 'f' }), { error: 'full' });
});

test('stored plans are cleaned: bad rows, check-in rows and repeated ids are dropped, and the rest sorted', () => {
  const good = { id: 'ok1', day: '2027-03-12', start: 600, minutes: 60, place: 'desert', kind: 'custom', title: '  Dunes ', ref: '' };
  const raw = [
    good,
    { ...good, id: 'ok1' },
    { ...good, id: 'early', day: '2027-03-11', start: 480 },
    { ...good, id: 'bad-day', day: '2027-02-30' },
    { ...good, id: 'bad-min', minutes: 5 },
    { ...good, id: 'bad-place', place: 'moon' },
    { ...good, id: 'checkin', kind: 'checkin' },
    { ...good, id: 'bad-tour', kind: 'tour', ref: 'hot-tub' },
    { ...good, id: 'no-title', title: '' },
    null,
    'junk',
  ];
  const out = cleanItems(raw);
  assert.deepEqual(out.map((i) => i.id), ['early', 'ok1']);
  assert.equal(out[1].title, 'Dunes');
  assert.deepEqual(cleanItems('not a list'), []);
});

test('only real calendar days pass', () => {
  assert.equal(validDay('2028-02-29'), true);
  assert.equal(validDay('2027-02-29'), false);
  assert.equal(validDay('2027-3-1'), false);
  assert.equal(validDay(''), false);
});

test('stays in My trip give a check-in and a check-out on their first and last day', () => {
  const stays: TripStay[] = [{ id: 's1', tent: 'dome' as TripStay['tent'], from: '2027-03-11', to: '2027-03-13', guests: 2, nights: 2, total: 300 }];
  const out = stayItems(stays);
  assert.deepEqual(out.map((i) => [i.kind, i.day, i.ref]), [
    ['checkin', '2027-03-11', 'dome'],
    ['checkout', '2027-03-13', 'dome'],
  ]);
  assert.ok(out[0].start > out[1].start, 'check-in is in the afternoon, check-out in the morning');
});

test('the calendar file sends Jordan time (UTC+3) as UTC, escapes text and folds long lines', () => {
  const now = new Date(Date.UTC(2027, 2, 10, 8, 5, 3));
  const text = buildIcs(
    [
      { id: 'a1', day: '2027-03-31', start: 1380, minutes: 180, summary: 'Night, drive; then tea', location: 'Camp\\Desert' },
      { id: 'b2', day: '2027-03-12', start: 480, minutes: 240, summary: 'ر'.repeat(70), location: 'Village' },
    ],
    now,
  );
  assert.ok(text.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n'));
  assert.ok(text.endsWith('END:VCALENDAR\r\n'));
  assert.ok(text.includes('DTSTART:20270331T200000Z\r\n'));
  assert.ok(text.includes('DTEND:20270331T230000Z\r\n'));
  assert.ok(text.includes('SUMMARY:Night\\, drive\\; then tea\r\n'));
  assert.ok(text.includes('LOCATION:Camp\\\\Desert\r\n'));
  assert.ok(text.includes('DTSTAMP:20270310T080503Z\r\n'));
  for (const line of text.split('\r\n')) {
    assert.ok(new TextEncoder().encode(line).length <= 75, `line too long: ${line.slice(0, 20)}`);
  }
});

test('an early start in Jordan falls on the previous UTC day, and the end follows the same shift', () => {
  const text = buildIcs([{ id: 'c3', day: '2027-01-01', start: 120, minutes: 60, summary: 'Early', location: 'Camp' }], new Date(Date.UTC(2026, 11, 1)));
  assert.ok(text.includes('DTSTART:20261231T230000Z\r\n'), '02:00 in Jordan is 23:00 UTC the day before');
  assert.ok(text.includes('DTEND:20270101T000000Z\r\n'), '03:00 in Jordan is 00:00 UTC');
});
