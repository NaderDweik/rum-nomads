// Sunrise, sunset and golden hour for Wadi Rum, and the viewpoint that faces each event.
// Pure functions only. Times are minutes after local midnight in Jordan time (UTC+3).
import { OBSERVER, JORDAN_UTC_OFFSET_H } from '../star-map/logic';

export const VIEWPOINTS = [
  { id: 'dune', facing: 90 },
  { id: 'rock', facing: 135 },
  { id: 'ledge', facing: 225 },
  { id: 'terrace', facing: 270 },
] as const;
export type ViewpointId = (typeof VIEWPOINTS)[number]['id'];

const SUNRISE_ALT = -0.833; // degrees: the sun's upper edge, with air bending the light
const GOLDEN_ALT = 6; // degrees: the warm light of the golden hour

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
const norm = (x: number, m: number) => ((x % m) + m) % m;

/** Day of the year for a YYYY-MM-DD calendar day (1 = 1 January). */
export function dayOfYear(day: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!m) return null;
  const y = Number(m[1]);
  const t = Date.UTC(y, Number(m[2]) - 1, Number(m[3]));
  // Refuse days that Date.UTC would roll over, such as 31 February.
  const d = new Date(t);
  if (d.getUTCFullYear() !== y || d.getUTCMonth() !== Number(m[2]) - 1 || d.getUTCDate() !== Number(m[3])) return null;
  return Math.round((t - Date.UTC(y, 0, 1)) / 86400000) + 1;
}

/** Solar declination (degrees) and equation of time (minutes) for a day of the year. */
export function solarDay(doy: number): { decl: number; eqTime: number } {
  const g = (2 * Math.PI * (doy - 1)) / 365;
  const eqTime =
    229.18 *
    (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl = deg(
    0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) -
      0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g),
  );
  return { decl, eqTime };
}

export type SunDay = {
  sunrise: number;
  sunset: number;
  noon: number;
  goldenAmEnd: number;
  goldenPmStart: number;
  azRise: number;
  azSet: number;
  azGoldAm: number;
  azGoldPm: number;
  daylight: number;
};

/**
 * Sun events for a day at the observer's position, or null when the sun does not rise or set
 * (not expected at Wadi Rum, but the maths needs the guard).
 */
export function sunDay(day: string, lat: number = OBSERVER.lat, lon: number = OBSERVER.lon): SunDay | null {
  const doy = dayOfYear(day);
  if (doy === null) return null;
  const { decl, eqTime } = solarDay(doy);
  const phi = rad(lat);
  const delta = rad(decl);
  const noonUtc = 720 - 4 * lon - eqTime; // minutes after UTC midnight
  const noon = norm(noonUtc + JORDAN_UTC_OFFSET_H * 60, 1440);

  // Hour angle (degrees) at which the sun is at altitude h0.
  const hourAngle = (h0: number) => {
    const c = (Math.sin(rad(h0)) - Math.sin(phi) * Math.sin(delta)) / (Math.cos(phi) * Math.cos(delta));
    return c < -1 || c > 1 ? null : deg(Math.acos(c));
  };
  // Azimuth (degrees from north, eastward) of the sun at altitude h0 on the morning side.
  const morningAz = (h0: number) => {
    const c = (Math.sin(delta) - Math.sin(rad(h0)) * Math.sin(phi)) / (Math.cos(rad(h0)) * Math.cos(phi));
    return deg(Math.acos(Math.min(1, Math.max(-1, c))));
  };

  const H = hourAngle(SUNRISE_ALT);
  const G = hourAngle(GOLDEN_ALT);
  if (H === null || G === null) return null;
  const sunrise = noon - 4 * H;
  const sunset = noon + 4 * H;
  return {
    sunrise,
    sunset,
    noon,
    goldenAmEnd: noon - 4 * G,
    goldenPmStart: noon + 4 * G,
    azRise: morningAz(SUNRISE_ALT),
    azSet: 360 - morningAz(SUNRISE_ALT),
    azGoldAm: morningAz(GOLDEN_ALT),
    azGoldPm: 360 - morningAz(GOLDEN_ALT),
    daylight: 8 * H,
  };
}

/** "HH:MM" with Latin digits, from minutes after midnight. */
export function hhmm(minutes: number): string {
  const m = Math.round(norm(minutes, 1440));
  const h = Math.floor(m / 60) % 24;
  const mm = m % 60;
  return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

/** Angle between two bearings, 0 to 180 degrees. */
export function bearingGap(a: number, b: number): number {
  const d = norm(Math.abs(a - b), 360);
  return d > 180 ? 360 - d : d;
}

/** Viewpoints ordered from the one that faces the bearing most directly. */
export function viewpointsFor(bearing: number): ViewpointId[] {
  return [...VIEWPOINTS]
    .sort((x, y) => bearingGap(x.facing, bearing) - bearingGap(y.facing, bearing))
    .map((v) => v.id);
}

/** Jordan calendar day for a moment, for the default date. */
export function jordanDay(nowMs: number): string {
  const d = new Date(nowMs + JORDAN_UTC_OFFSET_H * 3600000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}
