// Sky map maths for Wadi Rum: where the bright stars are for a given date and hour.
// Pure functions only. Star positions are J2000 catalogue values; precession, nutation and
// atmospheric refraction are ignored, which is fine for planning a night out (about a degree).
import { fmtDay, moonFor, parseDay } from '../../site/logic';

export const OBSERVER = { lat: 29.58, lon: 35.42 } as const; // Wadi Rum village, degrees
// Jordan keeps UTC+3 all year (permanent since October 2022), so a local hour is UTC+3.
export const JORDAN_UTC_OFFSET_H = 3;
const UNIX_EPOCH_JD = 2440587.5;
const J2000_JD = 2451545.0;

export type Star = { id: string; ra: number; dec: number; mag: number; en?: string; ar?: string };
// Right ascension and declination in degrees.
export const STARS: readonly Star[] = [
  { id: 'sirius', ra: 101.287, dec: -16.716, mag: -1.46, en: 'Sirius', ar: 'الشِّعرى اليمانية' },
  { id: 'canopus', ra: 95.988, dec: -52.696, mag: -0.74, en: 'Canopus', ar: 'سهيل' },
  { id: 'arcturus', ra: 213.915, dec: 19.182, mag: -0.05, en: 'Arcturus', ar: 'السماك الرامح' },
  { id: 'vega', ra: 279.234, dec: 38.784, mag: 0.03, en: 'Vega', ar: 'النسر الواقع' },
  { id: 'capella', ra: 79.172, dec: 45.998, mag: 0.08, en: 'Capella', ar: 'العيوق' },
  { id: 'rigel', ra: 78.634, dec: -8.202, mag: 0.13, en: 'Rigel', ar: 'رجل الجوزاء' },
  { id: 'procyon', ra: 114.826, dec: 5.225, mag: 0.34, en: 'Procyon', ar: 'الشِّعرى الشامية' },
  { id: 'betelgeuse', ra: 88.793, dec: 7.407, mag: 0.42, en: 'Betelgeuse', ar: 'منكب الجوزاء' },
  { id: 'altair', ra: 297.696, dec: 8.868, mag: 0.77, en: 'Altair', ar: 'النسر الطائر' },
  { id: 'aldebaran', ra: 68.98, dec: 16.509, mag: 0.85, en: 'Aldebaran', ar: 'الدبران' },
  { id: 'antares', ra: 247.352, dec: -26.432, mag: 1.06, en: 'Antares', ar: 'قلب العقرب' },
  { id: 'spica', ra: 201.298, dec: -11.161, mag: 1.04, en: 'Spica', ar: 'السماك الأعزل' },
  { id: 'pollux', ra: 116.329, dec: 28.026, mag: 1.14 },
  { id: 'fomalhaut', ra: 344.413, dec: -29.622, mag: 1.16, en: 'Fomalhaut', ar: 'فم الحوت' },
  { id: 'deneb', ra: 310.358, dec: 45.28, mag: 1.25, en: 'Deneb', ar: 'ذَنَب الدجاجة' },
  { id: 'regulus', ra: 152.093, dec: 11.967, mag: 1.35, en: 'Regulus', ar: 'قلب الأسد' },
  { id: 'polaris', ra: 37.954, dec: 89.264, mag: 1.98, en: 'Polaris', ar: 'نجم القطب' },
  { id: 'castor', ra: 113.649, dec: 31.888, mag: 1.58 },
  { id: 'bellatrix', ra: 81.283, dec: 6.35, mag: 1.64 },
  { id: 'alnilam', ra: 84.053, dec: -1.202, mag: 1.69 },
  { id: 'alnitak', ra: 85.19, dec: -1.943, mag: 1.77 },
  { id: 'mintaka', ra: 83.002, dec: -0.299, mag: 2.23 },
  { id: 'saiph', ra: 86.939, dec: -9.67, mag: 2.09 },
  { id: 'dubhe', ra: 165.932, dec: 61.751, mag: 1.79 },
  { id: 'merak', ra: 165.46, dec: 56.382, mag: 2.37 },
  { id: 'phecda', ra: 178.458, dec: 53.695, mag: 2.44 },
  { id: 'megrez', ra: 183.856, dec: 57.033, mag: 3.31 },
  { id: 'alioth', ra: 193.507, dec: 55.96, mag: 1.77 },
  { id: 'mizar', ra: 200.981, dec: 54.925, mag: 2.27 },
  { id: 'alkaid', ra: 206.885, dec: 49.313, mag: 1.86 },
  { id: 'caph', ra: 2.295, dec: 59.15, mag: 2.27 },
  { id: 'schedar', ra: 10.127, dec: 56.537, mag: 2.24 },
  { id: 'navi', ra: 14.177, dec: 60.717, mag: 2.47 },
  { id: 'ruchbah', ra: 21.408, dec: 60.236, mag: 2.68 },
  { id: 'segin', ra: 28.598, dec: 63.67, mag: 3.38 },
];

// Stick figures: pairs of star ids. Drawn only when both stars are above the horizon.
export const LINES: readonly [string, string][] = [
  // Big Dipper
  ['dubhe', 'merak'], ['merak', 'phecda'], ['phecda', 'megrez'], ['megrez', 'dubhe'],
  ['megrez', 'alioth'], ['alioth', 'mizar'], ['mizar', 'alkaid'],
  // Orion
  ['betelgeuse', 'bellatrix'], ['bellatrix', 'mintaka'], ['mintaka', 'alnilam'], ['alnilam', 'alnitak'],
  ['alnitak', 'saiph'], ['saiph', 'rigel'], ['rigel', 'mintaka'],
  // Cassiopeia
  ['caph', 'schedar'], ['schedar', 'navi'], ['navi', 'ruchbah'], ['ruchbah', 'segin'],
];

export type SkyStar = Star & { alt: number; az: number; visible: boolean };

const norm360 = (x: number) => ((x % 360) + 360) % 360;
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

/** Julian Day for a moment in UTC milliseconds. */
export function julianDay(utcMs: number): number {
  return utcMs / 86400000 + UNIX_EPOCH_JD;
}

/** Greenwich mean sidereal time in degrees for a Julian Day. */
export function gmstDeg(jd: number): number {
  const d = jd - J2000_JD;
  return norm360(280.46061837 + 360.98564736629 * d);
}

/**
 * UTC milliseconds for a Jordan local calendar day (YYYY-MM-DD) and hour (0 to 23).
 * Returns null for a day that is not a real calendar date or an hour out of range.
 */
export function jordanToUtcMs(day: string, hour: number): number | null {
  const t = parseDay(day);
  if (t === null || fmtDay(t) !== day || !Number.isInteger(hour) || hour < 0 || hour > 23) return null;
  return t + (hour - JORDAN_UTC_OFFSET_H) * 3600000;
}

/** Jordan calendar day and hour for a moment, for the "tonight" default. */
export function jordanNow(nowMs: number): { day: string; hour: number } {
  const local = nowMs + JORDAN_UTC_OFFSET_H * 3600000;
  const d = new Date(local);
  const day = fmtDay(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  return { day, hour: d.getUTCHours() };
}

/** Altitude above the horizon and azimuth (degrees from north, towards east) of a star. */
export function altAz(ra: number, dec: number, jd: number, lat: number = OBSERVER.lat, lon: number = OBSERVER.lon): { alt: number; az: number } {
  const lst = norm360(gmstDeg(jd) + lon);
  const H = rad(norm360(lst - ra));
  const phi = rad(lat);
  const delta = rad(dec);
  const sinAlt = Math.sin(delta) * Math.sin(phi) + Math.cos(delta) * Math.cos(phi) * Math.cos(H);
  const alt = deg(Math.asin(Math.min(1, Math.max(-1, sinAlt))));
  // Azimuth measured from south, westward (Meeus), then turned to north-based, eastward.
  const fromSouth = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(delta) * Math.cos(phi));
  return { alt, az: norm360(deg(fromSouth) + 180) };
}

/** Altitude of the sun in degrees, from the low-precision almanac formula (good to a small fraction of a degree). */
export function sunAltitude(jd: number): number {
  const n = jd - J2000_JD;
  const g = rad(357.528 + 0.9856003 * n);
  const lambda = rad(280.46 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g));
  const eps = rad(23.439 - 0.0000004 * n);
  const ra = norm360(deg(Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda))));
  const dec = deg(Math.asin(Math.sin(eps) * Math.sin(lambda)));
  return altAz(ra, dec, jd).alt;
}

/** True when the sky is too bright for stars: the sun is less than 6 degrees below the horizon. */
export function isDaylight(day: string, hour: number): boolean {
  const utc = jordanToUtcMs(day, hour);
  return utc !== null && sunAltitude(julianDay(utc)) > -6;
}

export const EVENING_HOUR = 21;

/** The day and hour the map opens on: the current hour if it is dark, otherwise 21:00 this evening. */
export function tonight(nowMs: number): { day: string; hour: number } {
  const now = jordanNow(nowMs);
  return isDaylight(now.day, now.hour) ? { day: now.day, hour: EVENING_HOUR } : now;
}

/** The catalogue at a Jordan date and hour, with each star's altitude and azimuth. */
export function skyAt(day: string, hour: number): SkyStar[] | null {
  const utc = jordanToUtcMs(day, hour);
  if (utc === null) return null;
  const jd = julianDay(utc);
  return STARS.map((s) => {
    const { alt, az } = altAz(s.ra, s.dec, jd);
    return { ...s, alt, az, visible: alt > 0 };
  });
}

/** Position on the chart: zenith in the centre, horizon on the rim, north up, east to the left (as seen from below). */
export function project(alt: number, az: number, radius: number): { x: number; y: number } | null {
  if (alt <= 0) return null;
  const r = radius * ((90 - alt) / 90);
  return { x: radius - r * Math.sin(rad(az)), y: radius - r * Math.cos(rad(az)) };
}

/** Eight-point compass index (0 = north, 1 = north-east, ...) for an azimuth. */
export function compassIndex(az: number): number {
  return Math.round(norm360(az) / 45) % 8;
}

export function moonLit(day: string): number {
  return Math.round(moonFor(day).illum * 100);
}

export function visibleCount(sky: readonly SkyStar[]): number {
  return sky.filter((s) => s.visible).length;
}

export type LabelSpot = { x: number; y: number; end: boolean };

/**
 * Where to write each star's name so that names do not cover each other. Earlier (brighter) stars choose first.
 * Returns null for a name with no free place: the star is still in the list beside the chart.
 */
export function placeLabels(stars: readonly { x: number; y: number; name: string }[], size = 2 * 195): (LabelSpot | null)[] {
  const taken: { l: number; r: number; t: number; b: number }[] = [];
  return stars.map(({ x, y, name }) => {
    const w = [...name.normalize('NFD').replace(/\p{M}/gu, '')].length * 6.6;
    const sides = x < size * 0.7 ? [false, true] : [true, false];
    for (const dy of [-7, 15]) {
      for (const end of sides) {
        const tx = end ? x - 7 : x + 7;
        const box = { l: end ? tx - w : tx, r: end ? tx : tx + w, t: y + dy - 11, b: y + dy + 4 };
        if (box.l < 0 || box.r > size) continue;
        if (taken.some((o) => box.l < o.r && box.r > o.l && box.t < o.b && box.b > o.t)) continue;
        taken.push(box);
        return { x: tx, y: y + dy, end };
      }
    }
    return null;
  });
}
