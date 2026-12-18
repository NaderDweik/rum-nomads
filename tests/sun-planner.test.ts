import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  VIEWPOINTS,
  bearingGap,
  dayOfYear,
  hhmm,
  jordanDay,
  solarDay,
  sunDay,
  viewpointsFor,
} from '../src/features/sun-planner/logic';

const near = (x: number, target: number, tol: number, what: string) =>
  assert.ok(Math.abs(x - target) <= tol, `${what}: ${x} not within ${tol} of ${target}`);

test('day of the year counts leap years correctly', () => {
  assert.equal(dayOfYear('2026-01-01'), 1);
  assert.equal(dayOfYear('2026-12-31'), 365);
  assert.equal(dayOfYear('2028-12-31'), 366);
  assert.equal(dayOfYear('2026-02-30'), null);
  assert.equal(dayOfYear('not a day'), null);
});

test('the sun is over the equator at the equinox and at its furthest on the solstices', () => {
  near(solarDay(dayOfYear('2026-03-20')!).decl, 0, 1, 'declination at the March equinox');
  near(solarDay(dayOfYear('2026-06-21')!).decl, 23.4, 0.6, 'declination at the June solstice');
  near(solarDay(dayOfYear('2026-12-21')!).decl, -23.4, 0.6, 'declination at the December solstice');
});

test('solar noon at Wadi Rum on the March equinox is about 12:46 Jordan time', () => {
  const s = sunDay('2026-03-20')!;
  near(s.noon, 12 * 60 + 46, 10, 'solar noon');
});

test('the equinox sun rises due east and sets due west', () => {
  const s = sunDay('2026-03-20')!;
  near(s.azRise, 90, 2, 'sunrise bearing');
  near(s.azSet, 270, 2, 'sunset bearing');
});

test('daylight is about ten hours at the December solstice and nearly fourteen in June', () => {
  const winter = sunDay('2026-12-21')!.daylight / 60;
  const summer = sunDay('2026-06-21')!.daylight / 60;
  assert.ok(winter > 10 && winter < 10.5, `winter ${winter} h`);
  assert.ok(summer > 13.8 && summer < 14.25, `summer ${summer} h`);
});

test('the events come in order and the golden hours are long enough to plan', () => {
  for (const day of ['2026-03-20', '2026-06-21', '2026-12-21']) {
    const s = sunDay(day)!;
    assert.ok(s.sunrise < s.goldenAmEnd && s.goldenAmEnd < s.noon, day);
    assert.ok(s.noon < s.goldenPmStart && s.goldenPmStart < s.sunset, day);
    assert.ok(s.goldenAmEnd - s.sunrise >= 10, `morning golden hour on ${day}`);
    assert.ok(s.sunset - s.goldenPmStart >= 10, `evening golden hour on ${day}`);
  }
});

test('a polar day returns no sun events instead of nonsense', () => {
  assert.equal(sunDay('2026-06-21', 80, 0), null);
  assert.equal(sunDay('2026-02-31'), null);
});

test('times print as HH:MM and wrap around midnight', () => {
  assert.equal(hhmm(0), '00:00');
  assert.equal(hhmm(12 * 60 + 46), '12:46');
  assert.equal(hhmm(-10), '23:50');
  assert.equal(hhmm(1450), '00:10');
});

test('bearings are compared across north', () => {
  assert.equal(bearingGap(350, 10), 20);
  assert.equal(bearingGap(0, 180), 180);
  assert.equal(bearingGap(90, 270), 180);
});

test('the viewpoint facing the sun comes first', () => {
  assert.equal(viewpointsFor(100)[0], 'dune');
  assert.equal(viewpointsFor(235)[0], 'ledge');
  assert.equal(viewpointsFor(235)[1], 'terrace');
  assert.equal(viewpointsFor(250)[0], 'terrace', 'a bearing of 250 is closer to the terrace');
  assert.equal(viewpointsFor(300)[0], 'terrace');
  assert.equal(new Set(viewpointsFor(10)).size, VIEWPOINTS.length);
});

test('"today" is read on the Jordan calendar', () => {
  assert.equal(jordanDay(Date.UTC(2026, 11, 15, 22, 30)), '2026-12-16');
  assert.equal(jordanDay(Date.UTC(2026, 11, 15, 9, 0)), '2026-12-15');
});
