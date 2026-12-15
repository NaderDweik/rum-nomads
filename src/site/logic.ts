// Pure booking, pricing, availability and moon logic for Rum Nomads.
// Dates are ISO day strings (YYYY-MM-DD) handled in UTC so that no timezone shifts a night.
import { tents, tours, WEEKEND_MULT, MAX_NIGHTS, type TentId, type TourId } from './content';

export const STORE = 'rum-nomads';
const DAY = 86400000;
const SYNODIC = 29.530588853;
// Reference new moon: 6 Jan 2000, 18:14 UTC.
const MOON_REF = Date.UTC(2000, 0, 6, 18, 14) / DAY;

export type Night = { day: string; rate: number; weekend: boolean; soldOut: boolean };
export type Quote = { nights: Night[]; total: number; soldOut: string[] };
export type StayError = { field: 'from' | 'to' | 'guests'; code: 'fromMissing' | 'fromPast' | 'toMissing' | 'toOrder' | 'tooLong' | 'sold' | 'guests' | 'guestsMin'; day?: string; cap?: number };
export type TripStay = { id: string; tent: TentId; from: string; to: string; guests: number; nights: number; total: number };
export type Addons = Record<TourId, number>;

const pad = (n: number) => String(n).padStart(2, '0');

export function parseDay(s: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  if (!m) return null;
  const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(t) ? null : t;
}

export function fmtDay(t: number): string {
  const d = new Date(t);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/** Today's date on the visitor's own calendar, as YYYY-MM-DD. */
export function localToday(): string {
  const n = new Date();
  return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`;
}

export function addDays(day: string, n: number): string {
  const t = parseDay(day);
  return t === null ? day : fmtDay(t + n * DAY);
}

export function nightCount(from: string, to: string): number {
  const a = parseDay(from);
  const b = parseDay(to);
  if (a === null || b === null) return 0;
  return Math.round((b - a) / DAY);
}

/** Every night from check-in (inclusive) up to check-out (exclusive). */
export function nightsList(from: string, to: string): string[] {
  const n = nightCount(from, to);
  const out: string[] = [];
  for (let i = 0; i < n; i++) out.push(addDays(from, i));
  return out;
}

export function isWeekendNight(day: string): boolean {
  const t = parseDay(day);
  if (t === null) return false;
  const dow = new Date(t).getUTCDay();
  return dow === 5 || dow === 6; // Friday and Saturday nights
}

/** Deterministic camp calendar: about one night in ten is sold out per tent. */
export function isSoldOut(tent: TentId, day: string): boolean {
  let h = 2166136261;
  const s = `${tent}|${day}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 10 === 0;
}

export function tentRate(tent: TentId, day: string): { rate: number; weekend: boolean } {
  const base = tents.find((t) => t.id === tent)?.rate ?? 0;
  const weekend = isWeekendNight(day);
  return { rate: weekend ? Math.round(base * WEEKEND_MULT) : base, weekend };
}

export function quote(tent: TentId, from: string, to: string): Quote {
  const nights: Night[] = nightsList(from, to).map((day) => {
    const r = tentRate(tent, day);
    return { day, rate: r.rate, weekend: r.weekend, soldOut: isSoldOut(tent, day) };
  });
  const total = nights.reduce((sum, n) => sum + n.rate, 0);
  return { nights, total, soldOut: nights.filter((n) => n.soldOut).map((n) => n.day) };
}

/** Returns the first problem with a stay, or null when it can be booked. */
export function validateStay(opts: { tent: TentId; from: string; to: string; guests: number; today: string }): StayError | null {
  const { tent, from, to, guests, today } = opts;
  const cap = tents.find((t) => t.id === tent)?.cap ?? 2;
  if (!parseDay(from)) return { field: 'from', code: 'fromMissing' };
  if (from < today) return { field: 'from', code: 'fromPast' };
  if (!parseDay(to)) return { field: 'to', code: 'toMissing' };
  if (nightCount(from, to) < 1) return { field: 'to', code: 'toOrder' };
  if (nightCount(from, to) > MAX_NIGHTS) return { field: 'to', code: 'tooLong' };
  if (!Number.isFinite(guests) || guests < 1) return { field: 'guests', code: 'guestsMin' };
  if (guests > cap) return { field: 'guests', code: 'guests', cap };
  const q = quote(tent, from, to);
  if (q.soldOut.length) return { field: 'to', code: 'sold', day: q.soldOut[0] };
  return null;
}

export function tourTotal(addons: Addons): number {
  return tours.reduce((sum, t) => sum + (addons[t.id] || 0) * t.unit, 0);
}

export function tripTotal(stays: TripStay[], addons: Addons): number {
  return stays.reduce((sum, s) => sum + s.total, 0) + tourTotal(addons);
}

export type MoonInfo = { age: number; illum: number; phase: number };

/** Moon age in days, illuminated fraction (0 to 1) and phase index 0 to 7, evaluated at 18:00 UTC. */
export function moonFor(day: string): MoonInfo {
  const t = parseDay(day);
  const days = t === null ? MOON_REF : t / DAY + 18 / 24;
  const age = (((days - MOON_REF) % SYNODIC) + SYNODIC) % SYNODIC;
  const illum = (1 - Math.cos((2 * Math.PI * age) / SYNODIC)) / 2;
  let phase = 7;
  if (age < 1.85 || age >= 27.68) phase = 0;
  else if (age < 5.53) phase = 1;
  else if (age < 9.22) phase = 2;
  else if (age < 12.91) phase = 3;
  else if (age < 16.61) phase = 4;
  else if (age < 20.3) phase = 5;
  else if (age < 23.99) phase = 6;
  return { age, illum, phase };
}

/** Darkness score 0 to 100 for a night: 100 means no moonlight at all. */
export function darkScore(illum: number): number {
  return Math.round((1 - illum) * 100);
}

export function starNights(from: string, to: string): { day: string; moon: MoonInfo; score: number }[] {
  return nightsList(from, addDays(to, 1)).map((day) => {
    const moon = moonFor(day);
    return { day, moon, score: darkScore(moon.illum) };
  });
}

/** Stargazing validation: returns an error code or null. */
export function validateStars(from: string, to: string): 'missing' | 'order' | 'long' | null {
  if (!parseDay(from) || !parseDay(to)) return 'missing';
  const n = nightCount(from, addDays(to, 1));
  if (n < 1) return 'order';
  if (n > MAX_NIGHTS) return 'long';
  return null;
}

// ---- Safe storage: every access is wrapped, so a blocked or full store never breaks the page. ----
export function loadKey<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(`${STORE}:${key}`);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function saveKey(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(`${STORE}:${key}`, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function emptyAddons(): Addons {
  return { jeep: 0, camel: 0, balloon: 0 };
}

export function cleanAddons(x: unknown): Addons {
  const out = emptyAddons();
  if (x && typeof x === 'object') {
    for (const t of tours) {
      const v = Number((x as Record<string, unknown>)[t.id]);
      out[t.id] = Number.isFinite(v) && v > 0 ? Math.min(Math.floor(v), t.max) : 0;
    }
  }
  return out;
}

export function cleanTrip(x: unknown): TripStay[] {
  if (!Array.isArray(x)) return [];
  return x.filter((s): s is TripStay => !!s && typeof s === 'object' && typeof (s as TripStay).id === 'string' && typeof (s as TripStay).tent === 'string');
}

export function newId(): string {
  return `${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
}
