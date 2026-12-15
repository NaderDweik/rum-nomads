// Hour-by-hour itinerary: stays and tours from My trip, plus the visitor's own plans, with rough drive times and a calendar file.
// Times are minutes after midnight in Jordan time and days are YYYY-MM-DD, so nothing depends on the visitor's timezone.
import { tours, type TourId } from '../../site/content';
import { addDays, cleanAddons, cleanTrip, fmtDay, parseDay, type Addons, type TripStay } from '../../site/logic';

export type Place = 'camp' | 'village' | 'desert';
export type Kind = 'checkin' | 'checkout' | 'tour' | 'custom';
/** `ref` is the tent id for check-in and check-out, the tour id for tours, and empty for custom plans. */
export type Item = { id: string; day: string; start: number; minutes: number; place: Place; kind: Kind; title: string; ref: string };

export const PLACES: Place[] = ['camp', 'village', 'desert'];
export const MAX_ITEMS = 60;
export const MAX_TITLE = 60;
export const MIN_MINUTES = 15;
export const MAX_MINUTES = 360;

/** Planning defaults for a stay. Check-in and check-out are not stored; they follow the stays in My trip. */
export const CHECK_IN = { start: 15 * 60, minutes: 30, place: 'camp' as Place };
export const CHECK_OUT = { start: 10 * 60, minutes: 30, place: 'camp' as Place };

/** Where each tour starts, its usual length and a typical start time. All can be changed in the form. */
export const TOUR_SETUP: Record<TourId, { place: Place; start: number; minutes: number }> = {
  jeep: { place: 'camp', start: 8 * 60, minutes: 240 },
  camel: { place: 'camp', start: 16 * 60, minutes: 120 },
  balloon: { place: 'village', start: 5 * 60, minutes: 180 },
};

const pad = (n: number) => String(n).padStart(2, '0');

/** A real calendar day as YYYY-MM-DD. parseDay alone would roll 30 February over into March. */
export function validDay(s: unknown): s is string {
  if (typeof s !== 'string') return false;
  const t = parseDay(s);
  return t !== null && fmtDay(t) === s;
}

/** Rough drive minutes between two places, by track or road. Symmetric, zero inside one place. */
const DRIVE: Record<string, number> = { 'camp-desert': 15, 'camp-village': 20, 'desert-village': 25 };
export function driveMinutes(a: Place, b: Place): number {
  if (a === b) return 0;
  return DRIVE[[a, b].sort().join('-')] ?? 0;
}

/** "HH:MM" to minutes after midnight, or null. */
export function parseTime(s: string): number | null {
  const m = /^(\d{2}):(\d{2})$/.exec(s || '');
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  return h <= 23 && min <= 59 ? h * 60 + min : null;
}

export function fmtTime(minutes: number): string {
  return `${pad(Math.floor(minutes / 60) % 24)}:${pad(minutes % 60)}`;
}

/** Clean up a plan name: one line, no extra spaces, 1 to MAX_TITLE characters. */
export function cleanTitle(x: unknown): string | null {
  if (typeof x !== 'string') return null;
  const s = x.replace(/\s+/g, ' ').trim();
  return s.length >= 1 && s.length <= MAX_TITLE ? s : null;
}

/** Check-in and check-out for every stay in My trip, on the first and last night's days. */
export function stayItems(stays: TripStay[]): Item[] {
  return stays.flatMap((s) => [
    { id: `${s.id}-in`, day: s.from, start: CHECK_IN.start, minutes: CHECK_IN.minutes, place: CHECK_IN.place, kind: 'checkin' as Kind, title: '', ref: s.tent },
    { id: `${s.id}-out`, day: s.to, start: CHECK_OUT.start, minutes: CHECK_OUT.minutes, place: CHECK_OUT.place, kind: 'checkout' as Kind, title: '', ref: s.tent },
  ]).filter((i) => validDay(i.day));
}

/** Tours from My trip that still have no time in the itinerary. */
export function tourLeft(items: Item[], addons: Addons, tour: TourId): number {
  const planned = items.filter((i) => i.kind === 'tour' && i.ref === tour).length;
  return Math.max(0, addons[tour] - planned);
}

export function sortItems(items: Item[]): Item[] {
  return [...items].sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.start - b.start || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)));
}

/** Keeps only well-formed plans the visitor made (tours and custom). Anything else in storage is dropped. */
export function cleanItems(x: unknown): Item[] {
  if (!Array.isArray(x)) return [];
  const seen = new Set<string>();
  const out: Item[] = [];
  for (const r of x) {
    if (!r || typeof r !== 'object') continue;
    const o = r as Record<string, unknown>;
    const day = validDay(o.day) ? o.day : null;
    const start = typeof o.start === 'number' && Number.isInteger(o.start) && o.start >= 0 && o.start < 1440 ? o.start : null;
    const minutes = typeof o.minutes === 'number' && Number.isInteger(o.minutes) && o.minutes >= MIN_MINUTES && o.minutes <= MAX_MINUTES ? o.minutes : null;
    const place = PLACES.find((p) => p === o.place) ?? null;
    const id = typeof o.id === 'string' && o.id.length >= 1 && o.id.length <= 40 ? o.id : null;
    if (!day || start === null || minutes === null || !place || !id || seen.has(id)) continue;
    let item: Item | null = null;
    if (o.kind === 'tour' && tours.some((t) => t.id === o.ref)) {
      item = { id, day, start, minutes, place, kind: 'tour', title: '', ref: String(o.ref) };
    } else if (o.kind === 'custom') {
      const title = cleanTitle(o.title);
      if (title) item = { id, day, start, minutes, place, kind: 'custom', title, ref: '' };
    }
    if (item) {
      seen.add(id);
      out.push(item);
    }
  }
  return sortItems(out).slice(0, MAX_ITEMS);
}

/** What the visitor submits in the form. */
export type Draft = { what: string; title: string; day: string; time: string; minutes: number; place: string };
export type ItemError = 'whatMissing' | 'titleMissing' | 'titleLong' | 'dayMissing' | 'dayPast' | 'timeMissing' | 'minutesRange' | 'placeMissing' | 'noneLeft' | 'full';

/** Turns a form draft into a plan, or returns the first problem. `stored` is the visitor's saved plans only. */
export function makeItem(
  d: Draft,
  ctx: { today: string; stored: Item[]; addons: Addons; id: string },
): { item: Item } | { error: ItemError } {
  if (ctx.stored.length >= MAX_ITEMS) return { error: 'full' };
  const day = validDay(d.day) ? d.day : null;
  if (!day) return { error: 'dayMissing' };
  if (day < ctx.today) return { error: 'dayPast' };
  const start = parseTime(d.time);
  if (start === null) return { error: 'timeMissing' };
  if (!Number.isInteger(d.minutes) || d.minutes < MIN_MINUTES || d.minutes > MAX_MINUTES) return { error: 'minutesRange' };
  const place = PLACES.find((p) => p === d.place);
  if (!place) return { error: 'placeMissing' };

  if (d.what === 'custom') {
    const raw = d.title.replace(/\s+/g, ' ').trim();
    if (!raw) return { error: 'titleMissing' };
    const title = cleanTitle(raw);
    if (!title) return { error: 'titleLong' };
    return { item: { id: ctx.id, day, start, minutes: d.minutes, place, kind: 'custom', title, ref: '' } };
  }
  const tour = tours.find((t) => t.id === d.what);
  if (!tour) return { error: 'whatMissing' };
  if (tourLeft(ctx.stored, ctx.addons, tour.id) < 1) return { error: 'noneLeft' };
  return { item: { id: ctx.id, day, start, minutes: d.minutes, place, kind: 'tour', title: '', ref: tour.id } };
}

/** Reads the add-ons and trip, so the page can list what still needs a time. */
export function tripFrom(stored: unknown, addons: unknown): { stays: TripStay[]; addons: Addons } {
  return { stays: cleanTrip(stored), addons: cleanAddons(addons) };
}

export type Note = { reason: 'overlap' | 'travel'; minutes: number } | null;

/** Checks two neighbouring items on the same day. Overlap, or not enough time to drive between places. */
export function travelNote(prev: Item, next: Item): Note {
  if (prev.day !== next.day) return null;
  const gap = next.start - (prev.start + prev.minutes);
  if (gap < 0) return { reason: 'overlap', minutes: -gap };
  const drive = driveMinutes(prev.place, next.place);
  if (gap < drive) return { reason: 'travel', minutes: drive - gap };
  return null;
}

/** Day and time of an end that may pass midnight. */
export function endOf(day: string, start: number, minutes: number): { day: string; minutes: number } {
  const total = start + minutes;
  return { day: addDays(day, Math.floor(total / 1440)), minutes: total % 1440 };
}

export type IcsEvent = { id: string; day: string; start: number; minutes: number; summary: string; location: string };

/** Calendar text: escape the special characters and keep each line under 75 octets (RFC 5545). */
function icsText(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r\n|\r|\n/g, '\\n');
}

function foldLine(line: string): string {
  const enc = new TextEncoder();
  const out: string[] = [];
  let cur = '';
  let bytes = 0;
  const limit = 75;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (bytes + n > (out.length === 0 ? limit : limit - 1)) {
      out.push(cur);
      cur = '';
      bytes = 0;
    }
    cur += ch;
    bytes += n;
  }
  out.push(cur);
  return out.join('\r\n ');
}

/** Jordan is UTC+3 all year (no daylight saving since 2022), so a planned clock time is sent as UTC, three hours earlier. Calendars then show it right in any timezone. */
export const JORDAN_OFFSET_MIN = 180;
function icsUtc(day: string, minutes: number): string {
  const total = minutes - JORDAN_OFFSET_MIN;
  const d = addDays(day, Math.floor(total / 1440));
  const m = ((total % 1440) + 1440) % 1440;
  return `${d.replace(/-/g, '')}T${pad(Math.floor(m / 60))}${pad(m % 60)}00Z`;
}

export function buildIcs(events: IcsEvent[], now: Date): string {
  const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`;
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Rum Nomads//Itinerary//EN', 'CALSCALE:GREGORIAN'];
  for (const e of events) {
    const end = endOf(e.day, e.start, e.minutes);
    lines.push(
      'BEGIN:VEVENT',
      `UID:${e.id}@rum-nomads`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${icsUtc(e.day, e.start)}`,
      `DTEND:${icsUtc(end.day, end.minutes)}`,
      `SUMMARY:${icsText(e.summary)}`,
      `LOCATION:${icsText(e.location)}`,
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(foldLine).join('\r\n') + '\r\n';
}
