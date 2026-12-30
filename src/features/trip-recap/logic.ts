// Trip recap: what the visitor really saved, counted for one year. Pure, no DOM.
import { darkScore, moonFor, nightsList, type Addons, type TripStay } from '../../site/logic';

/** A night counts as dark-sky when the moon lights at most 30% of the sky (darkness score 70 or more). */
export const DARK_SCORE = 70;

export interface Recap {
  year: number;
  nights: number;
  darkNights: number;
  duneRides: number;
  sample: boolean;
}

/** The current year and the one before, newest first. */
export function yearOptions(today: string): number[] {
  const y = Number(today.slice(0, 4));
  return [y, y - 1];
}

/**
 * Stays are counted in the year they check in. Nights that have not happened yet (when `today` is given) are left out.
 * Tours are saved for the whole trip, not per stay, so jeep and camel rides count in the year the trip starts, once the trip has started.
 */
export function recapFor(stays: TripStay[], addons: Addons, year: number, today?: string): Recap {
  const mine = stays.filter((s) => Number(s.from.slice(0, 4)) === year);
  const past = (d: string) => today === undefined || d < today;
  const nightDays = mine.flatMap((s) => (today === undefined ? [] : nightsList(s.from, s.to).filter(past)));
  const nights = today === undefined ? mine.reduce((n, s) => n + s.nights, 0) : nightDays.length;
  const darkNights = (today === undefined ? mine.flatMap((s) => nightsList(s.from, s.to)) : nightDays).filter((d) => darkScore(moonFor(d).illum) >= DARK_SCORE).length;
  const first = stays.map((s) => s.from).sort()[0];
  const tripYear = first ? Number(first.slice(0, 4)) : NaN;
  const duneRides = tripYear === year && mine.length && past(first) ? (addons.jeep || 0) + (addons.camel || 0) : 0;
  return { year, nights, darkNights, duneRides, sample: false };
}

/** Shown when nothing is saved for the year. Always marked as an example on the page and on the card. */
export function sampleRecap(year: number): Recap {
  return { year, nights: 3, darkNights: 2, duneRides: 1, sample: true };
}

export const hasData = (r: Recap) => !r.sample && r.nights > 0;
