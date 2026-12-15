// Month-by-month weather for Wadi Rum: temperatures, wind, rain and what to wear.
// These are APPROXIMATE TYPICAL values for planning only, not forecasts or measured records. Check the forecast before you travel.
import { parseDay, type TripStay } from '../../site/logic';

export type Wind = 'calm' | 'breezy' | 'windy';
export type Climate = { hi: number; lo: number; rainDays: number; wind: Wind; dust: boolean };
export type Wear = 'sunHat' | 'sunscreen' | 'water' | 'lightLong' | 'sturdyShoes' | 'fleece' | 'warmJacket' | 'warmHat' | 'waterproof' | 'windproof' | 'dustScarf';

/** Index 1 to 12. Daytime high and night low in °C, rain days per month, usual wind and whether dust days are common. */
export const CLIMATE: Record<number, Climate> = {
  1: { hi: 14, lo: 1, rainDays: 3, wind: 'windy', dust: false },
  2: { hi: 16, lo: 2, rainDays: 3, wind: 'windy', dust: false },
  3: { hi: 20, lo: 6, rainDays: 2, wind: 'windy', dust: true },
  4: { hi: 24, lo: 10, rainDays: 1, wind: 'windy', dust: true },
  5: { hi: 29, lo: 14, rainDays: 0, wind: 'breezy', dust: true },
  6: { hi: 33, lo: 18, rainDays: 0, wind: 'breezy', dust: false },
  7: { hi: 35, lo: 20, rainDays: 0, wind: 'breezy', dust: false },
  8: { hi: 35, lo: 20, rainDays: 0, wind: 'breezy', dust: false },
  9: { hi: 32, lo: 17, rainDays: 0, wind: 'calm', dust: false },
  10: { hi: 28, lo: 13, rainDays: 0, wind: 'calm', dust: false },
  11: { hi: 21, lo: 8, rainDays: 1, wind: 'calm', dust: false },
  12: { hi: 16, lo: 3, rainDays: 2, wind: 'windy', dust: false },
};

export const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

/** What to wear, from the day's heat, the night's cold, wind, dust and rain. Always sturdy shoes: the ground is rock and sand. */
export function wearFor(month: number): Wear[] {
  const c = CLIMATE[month];
  if (!c) return [];
  const out: Wear[] = ['sturdyShoes'];
  if (c.hi >= 28) out.push('sunHat', 'sunscreen', 'water', 'lightLong');
  else if (c.hi >= 18) out.push('sunHat', 'sunscreen', 'water');
  if (c.lo <= 10) out.push('fleece');
  if (c.lo <= 5) out.push('warmJacket', 'warmHat');
  if (c.rainDays >= 1) out.push('waterproof');
  if (c.wind === 'windy') out.push('windproof');
  if (c.dust) out.push('dustScarf');
  return out;
}

/** Flash floods can come down the wadis after any rain. Shown in every month that has rain days. */
export function floodNote(month: number): boolean {
  return (CLIMATE[month]?.rainDays ?? 0) >= 1;
}

/** Desert nights are cold: at or below 3 degrees the tent and the ground can be near or below freezing. */
export function frostNote(month: number): boolean {
  const c = CLIMATE[month];
  return !!c && c.lo <= 3;
}

/** Months a stay touches, from check-in to the night before check-out, in the order they occur (a stay from 30 December starts in December, then January). */
export function monthsOfStays(stays: TripStay[]): number[] {
  const seen = new Set<number>();
  for (const s of stays) {
    const a = parseDay(s.from);
    const b = parseDay(s.to);
    if (a === null || b === null || b <= a) continue;
    for (let t = a; t < b; t += 86400000) seen.add(new Date(t).getUTCMonth() + 1);
  }
  return [...seen];
}

/** Starting month: the first month of the first stay, else the current month on the visitor's calendar. */
export function startMonth(stays: TripStay[], today: string): number {
  const first = monthsOfStays(stays)[0];
  if (first) return first;
  const t = parseDay(today);
  return t === null ? 1 : new Date(t).getUTCMonth() + 1;
}
