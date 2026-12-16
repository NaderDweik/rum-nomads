import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LINES,
  OBSERVER,
  STARS,
  altAz,
  compassIndex,
  gmstDeg,
  isDaylight,
  jordanNow,
  jordanToUtcMs,
  julianDay,
  placeLabels,
  project,
  skyAt,
  sunAltitude,
  tonight,
} from '../src/features/star-map/logic';
import { en, ar } from '../src/features/star-map/strings';

const star = (id: string) => {
  const s = STARS.find((x) => x.id === id);
  assert.ok(s, `unknown star ${id}`);
  return s;
};

/** Highest altitude a star reaches on a given day, sampled every minute. */
function maxAltOnDay(ra: number, dec: number, dayUtcMs: number) {
  let best = { alt: -90, az: 0 };
  for (let m = 0; m < 1440; m++) {
    const r = altAz(ra, dec, julianDay(dayUtcMs + m * 60000));
    if (r.alt > best.alt) best = r;
  }
  return best;
}
const DAY = Date.UTC(2026, 11, 15);

test('sidereal time at the J2000 epoch is 280.46 degrees', () => {
  assert.ok(Math.abs(gmstDeg(2451545.0) - 280.46061837) < 1e-6);
  assert.equal(julianDay(Date.UTC(2000, 0, 1, 12)), 2451545.0);
});

test('a Jordan hour is UTC+3, including the hours that fall on the previous day', () => {
  assert.equal(jordanToUtcMs('2026-12-15', 0), Date.UTC(2026, 11, 14, 21));
  assert.equal(jordanToUtcMs('2026-12-15', 23), Date.UTC(2026, 11, 15, 20));
});

test('impossible dates and hours are refused', () => {
  assert.equal(jordanToUtcMs('2026-02-30', 12), null);
  assert.equal(jordanToUtcMs('2026-13-01', 12), null);
  assert.equal(jordanToUtcMs('15/12/2026', 12), null);
  assert.equal(jordanToUtcMs('2026-12-15', 24), null);
  assert.equal(jordanToUtcMs('2026-12-15', 1.5), null);
  assert.equal(skyAt('2026-02-30', 12), null);
});

test('"tonight" is read on the Jordan calendar, not the visitor one', () => {
  // 22:30 UTC on 15 December is 01:30 on 16 December in Jordan.
  assert.deepEqual(jordanNow(Date.UTC(2026, 11, 15, 22, 30)), { day: '2026-12-16', hour: 1 });
  assert.deepEqual(jordanNow(Date.UTC(2026, 11, 15, 9, 0)), { day: '2026-12-15', hour: 12 });
});

test('Polaris stays about one latitude above the horizon all day', () => {
  for (let m = 0; m < 1440; m += 37) {
    const { alt } = altAz(star('polaris').ra, star('polaris').dec, julianDay(DAY + m * 60000));
    assert.ok(Math.abs(alt - OBSERVER.lat) < 1, `alt ${alt} at minute ${m}`);
  }
});

test('Vega reaches the expected height at its upper transit, north of the zenith', () => {
  const v = star('vega');
  const top = maxAltOnDay(v.ra, v.dec, DAY);
  assert.ok(Math.abs(top.alt - (90 - Math.abs(OBSERVER.lat - v.dec))) < 0.1, `max alt ${top.alt}`);
  // Vega is further north than Wadi Rum, so it passes north of the zenith.
  assert.ok(top.az < 1 || top.az > 359, `azimuth ${top.az}`);
});

test('Sirius transits to the south, as it is further south than Wadi Rum', () => {
  const s = star('sirius');
  const top = maxAltOnDay(s.ra, s.dec, DAY);
  assert.ok(Math.abs(top.az - 180) < 0.5, `azimuth ${top.az}`);
  assert.ok(Math.abs(top.alt - (90 - Math.abs(OBSERVER.lat - s.dec))) < 0.1);
});

test('Canopus only just clears the southern horizon from Wadi Rum', () => {
  const c = star('canopus');
  const top = maxAltOnDay(c.ra, c.dec, DAY);
  assert.ok(top.alt > 5 && top.alt < 8, `max alt ${top.alt}`);
});

test('a star far enough south never rises over Wadi Rum', () => {
  const top = maxAltOnDay(186.65, -70, DAY);
  assert.ok(top.alt < 0, `max alt ${top.alt}`);
  assert.equal(skyAt('2026-12-15', 21)?.find((s) => s.id === 'polaris')?.visible, true);
});

test('the chart puts north at the top, east on the left and the zenith in the middle', () => {
  const R = 100;
  assert.deepEqual(project(90, 0, R), { x: 100, y: 100 });
  const north = project(10, 0, R)!;
  assert.ok(north.x === 100 && north.y < 100);
  const east = project(10, 90, R)!;
  assert.ok(east.x < 100 && Math.abs(east.y - 100) < 1e-9);
  const west = project(10, 270, R)!;
  assert.ok(west.x > 100);
  const rim = project(0.0001, 45, R)!;
  assert.ok(Math.hypot(rim.x - 100, rim.y - 100) > 99.9);
  assert.equal(project(0, 45, R), null);
  assert.equal(project(-20, 45, R), null);
});

test('compass points are assigned at the mid-points between them', () => {
  assert.equal(compassIndex(0), 0);
  assert.equal(compassIndex(22.4), 0);
  assert.equal(compassIndex(22.6), 1);
  assert.equal(compassIndex(90), 2);
  assert.equal(compassIndex(180), 4);
  assert.equal(compassIndex(270), 6);
  assert.equal(compassIndex(359.5), 0);
  assert.equal(compassIndex(-90), 6);
});

test('the sky list is complete and each star is flagged visible only above the horizon', () => {
  const sky = skyAt('2026-12-15', 21);
  assert.ok(sky);
  assert.equal(sky.length, STARS.length);
  for (const s of sky) assert.equal(s.visible, s.alt > 0, s.id);
  assert.ok(sky.some((s) => s.visible));
});

test('catalogue and figure data are consistent', () => {
  const ids = STARS.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length, 'star ids are unique');
  for (const [a, b] of LINES) {
    assert.ok(ids.includes(a) && ids.includes(b), `line ${a}-${b}`);
  }
  for (const s of STARS) {
    assert.ok(s.ra >= 0 && s.ra < 360 && s.dec >= -90 && s.dec <= 90, s.id);
  }
});

test('every labelled star has the same names in both languages', () => {
  for (const s of STARS) {
    if (s.en || s.ar) assert.ok(s.en && s.ar, `${s.id} needs both names to be labelled`);
  }
  assert.equal(en.compass.length, 8);
  assert.equal(ar.compass.length, 8);
  assert.deepEqual(Object.keys(ar.dirs).sort(), Object.keys(en.dirs).sort());
});

test('the sun stands at the right height at local noon on the solstices', () => {
  // Highest altitude of the day = 90 - latitude + declination (23.44 in June, -23.44 in December).
  const peak = (day: string) => {
    const from = julianDay(jordanToUtcMs(day, 10)!);
    let max = -90;
    for (let m = 0; m < 240; m++) max = Math.max(max, sunAltitude(from + m / 1440));
    return max;
  };
  assert.ok(Math.abs(peak('2026-06-21') - (90 - OBSERVER.lat + 23.44)) < 0.1);
  assert.ok(Math.abs(peak('2026-12-21') - (90 - OBSERVER.lat - 23.44)) < 0.1);
});

test('daylight follows the season and rejects bad dates', () => {
  assert.equal(isDaylight('2026-12-15', 15), true);
  assert.equal(isDaylight('2026-12-15', 19), false);
  assert.equal(isDaylight('2026-06-21', 19), true);
  for (const d of ['2026-03-21', '2026-06-21', '2026-09-21', '2026-12-21']) assert.equal(isDaylight(d, 21), false);
  assert.equal(isDaylight('nope', 12), false);
});

test('tonight opens on the evening by day and on the current hour after dark', () => {
  assert.deepEqual(tonight(jordanToUtcMs('2026-12-15', 14)!), { day: '2026-12-15', hour: 21 });
  assert.deepEqual(tonight(jordanToUtcMs('2026-12-15', 23)!), { day: '2026-12-15', hour: 23 });
  assert.deepEqual(tonight(jordanToUtcMs('2026-12-15', 2)!), { day: '2026-12-15', hour: 2 });
});

test('star names never share a place and a crowded one is left out', () => {
  const spots = placeLabels(Array.from({ length: 6 }, () => ({ x: 100, y: 100, name: 'Rigel' })));
  const used = spots.filter((s) => s !== null).map((s) => `${s.x},${s.y}`);
  assert.equal(used.length, 4);
  assert.equal(new Set(used).size, 4);
  assert.equal(placeLabels([{ x: 380, y: 100, name: 'Betelgeuse' }])[0]?.end, true);
});
