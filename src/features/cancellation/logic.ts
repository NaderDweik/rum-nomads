// Cancellation: the sample policy on a timeline, the refund for the saved trip, and a darker moon date. Pure, no DOM.
import { addDays, darkScore, isSoldOut, moonFor, nightCount, nightsList, quote, tripTotal, type Addons, type TripStay } from '../../site/logic';
import type { TentId } from '../../site/content';

/** Sample terms for this demo: the share of the trip refunded by days left before check-in. */
export const POLICY: { fromDays: number; percent: number }[] = [
  { fromDays: 30, percent: 100 },
  { fromDays: 14, percent: 50 },
  { fromDays: 7, percent: 25 },
  { fromDays: 0, percent: 0 },
];
export const SCALE_DAYS = 45;
export const SHIFT_DAYS = 10;

/** Whole days from today to check-in. Negative once the trip has started. */
export function daysUntil(checkIn: string, today: string): number {
  return nightCount(today, checkIn);
}

export function refundPercent(daysLeft: number): number {
  return (POLICY.find((p) => daysLeft >= p.fromDays) ?? POLICY[POLICY.length - 1]).percent;
}

/** Whole money only: the refund rounds down, never up. */
export function refundAmount(total: number, daysLeft: number): number {
  return Math.floor((total * refundPercent(daysLeft)) / 100);
}

export interface Booking { checkIn: string; checkOut: string; total: number; tent: TentId; nights: number }

/** The saved trip as one booking: first check-in, last check-out, and the total with tours. */
export function bookingOf(stays: TripStay[], addons: Addons): Booking | null {
  if (!stays.length) return null;
  const checkIn = stays.map((s) => s.from).sort()[0];
  const checkOut = stays.map((s) => s.to).sort().at(-1)!;
  return { checkIn, checkOut, total: tripTotal(stays, addons), tent: stays[0].tent, nights: stays.reduce((n, s) => n + s.nights, 0) };
}

/** Average darkness (0 to 100) over the nights from check-in up to check-out. */
export function avgDark(from: string, to: string): number {
  const nights = nightsList(from, to);
  if (!nights.length) return 0;
  return nights.reduce((sum, d) => sum + darkScore(moonFor(d).illum), 0) / nights.length;
}

/**
 * A stay of the same length, up to 10 days earlier or later, whose nights are darker than the current ones.
 * Sold-out nights and past dates are skipped. Null when nothing is darker.
 */
export function darkerDates(from: string, to: string, today: string, tent: TentId): { from: string; to: string; score: number; gain: number } | null {
  const n = nightCount(from, to);
  if (n < 1) return null;
  const now = avgDark(from, to);
  let best: { from: string; to: string; score: number; gain: number } | null = null;
  for (let shift = -SHIFT_DAYS; shift <= SHIFT_DAYS; shift++) {
    if (shift === 0) continue;
    const f = addDays(from, shift);
    if (f < today) continue;
    const t = addDays(f, n);
    if (nightsList(f, t).some((d) => isSoldOut(tent, d))) continue;
    const score = avgDark(f, t);
    if (score > now && (!best || score > best.score)) best = { from: f, to: t, score, gain: Math.round(score - now) };
  }
  return best;
}

/** Shown only when nothing is saved: a two-night sample stay, marked as sample on the page. */
export function sampleBooking(today: string): Booking {
  const checkIn = addDays(today, 20);
  const checkOut = addDays(checkIn, 2);
  const tent: TentId = 'bedouin';
  return { checkIn, checkOut, total: quote(tent, checkIn, checkOut).total, tent, nights: 2 };
}
