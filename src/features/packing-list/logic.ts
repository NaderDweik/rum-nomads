// Packing list rules: which items a desert trip needs and how many of each.
// Pure functions only: no DOM, no storage.

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
export type Season = (typeof SEASONS)[number];

export const TOURS = ['jeep', 'camel', 'balloon'] as const;
export type Tour = (typeof TOURS)[number];

export const CATEGORIES = ['clothes', 'sun', 'camp', 'power', 'health', 'papers', 'tours'] as const;
export type Category = (typeof CATEGORIES)[number];

export const MIN_NIGHTS = 1;
export const MAX_NIGHTS = 30;
export const DEFAULT_NIGHTS = 3;

export type Need = { id: string; category: Category; qty: number };
export type Setup = { season: Season; nights: number; tours: readonly Tour[] };

type Rule = {
  id: string;
  category: Category;
  seasons?: readonly Season[];
  tour?: Tour;
  qty?: (nights: number) => number;
};

// One clean set per night plus one spare, capped at what a guest can reasonably carry.
const spare = (max: number) => (n: number) => Math.min(n + 1, max);

const RULES: readonly Rule[] = [
  { id: 'tshirts', category: 'clothes', qty: spare(8) },
  { id: 'underwear', category: 'clothes', qty: spare(10) },
  { id: 'socks', category: 'clothes', qty: spare(10) },
  { id: 'trousers', category: 'clothes', qty: (n) => (n >= 3 ? 2 : 1) },
  { id: 'sleepwear', category: 'clothes' },
  { id: 'walking-shoes', category: 'clothes' },
  { id: 'sandals', category: 'clothes' },
  { id: 'warm-jacket', category: 'clothes', seasons: ['winter'] },
  { id: 'thermal', category: 'clothes', seasons: ['winter'] },
  { id: 'hat-gloves', category: 'clothes', seasons: ['winter'] },
  { id: 'fleece', category: 'clothes', seasons: ['spring', 'autumn'] },
  { id: 'hat', category: 'sun' },
  { id: 'sunglasses', category: 'sun' },
  { id: 'sunscreen', category: 'sun' },
  { id: 'lip-balm', category: 'sun' },
  { id: 'long-sleeve', category: 'sun', seasons: ['summer'] },
  { id: 'cooling-towel', category: 'sun', seasons: ['summer'] },
  { id: 'water-bottle', category: 'sun' },
  { id: 'headlamp', category: 'camp' },
  { id: 'towel', category: 'camp' },
  { id: 'toiletries', category: 'camp' },
  { id: 'phone-charger', category: 'power' },
  { id: 'power-bank', category: 'power' },
  { id: 'medicines', category: 'health' },
  { id: 'first-aid', category: 'health' },
  { id: 'passport', category: 'papers' },
  { id: 'booking', category: 'papers' },
  { id: 'cash', category: 'papers' },
  { id: 'scarf', category: 'tours', tour: 'jeep' },
  { id: 'closed-shoes', category: 'tours', tour: 'camel' },
  { id: 'balloon-layer', category: 'tours', tour: 'balloon' },
];

export function itemIds(): string[] {
  return RULES.map((r) => r.id);
}

/** Season for a calendar month (1 = January). Winter is December to February. */
export function seasonOf(month: number): Season {
  if (!Number.isInteger(month) || month < 1 || month > 12) throw new RangeError(`month out of range: ${month}`);
  if (month === 12 || month <= 2) return 'winter';
  if (month <= 5) return 'spring';
  if (month <= 8) return 'summer';
  return 'autumn';
}

/** A whole number of nights from 1 to 30, or null. Accepts numbers and numeric text. */
export function parseNights(raw: unknown): number | null {
  const n = typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : raw;
  return typeof n === 'number' && Number.isInteger(n) && n >= MIN_NIGHTS && n <= MAX_NIGHTS ? n : null;
}

/** Tours in canonical order, without duplicates or unknown names. */
export function cleanTours(raw: unknown): Tour[] {
  if (!Array.isArray(raw)) return [];
  return TOURS.filter((t) => raw.includes(t));
}

/** Ticked item ids that exist in the list, without duplicates. Anything else is dropped. */
export function cleanChecked(raw: unknown, valid: readonly string[]): string[] {
  if (!Array.isArray(raw)) return [];
  const known = new Set(valid);
  return [...new Set(raw)].filter((x): x is string => typeof x === 'string' && known.has(x));
}

export function buildList(setup: Setup): Need[] {
  const nights = Math.min(MAX_NIGHTS, Math.max(MIN_NIGHTS, Math.round(setup.nights)));
  const tours = cleanTours(setup.tours);
  return RULES.filter(
    (r) => (!r.seasons || r.seasons.includes(setup.season)) && (!r.tour || tours.includes(r.tour)),
  ).map((r) => ({ id: r.id, category: r.category, qty: r.qty ? r.qty(nights) : 1 }));
}

/** Starting values from the saved trip: total nights of all stays, and tours with a booking. */
export function setupFromTrip(
  stays: readonly { nights: number }[],
  addons: Partial<Record<Tour, number>>,
): { nights: number; tours: Tour[] } {
  const total = stays.reduce((sum, s) => sum + (Number.isFinite(s.nights) ? s.nights : 0), 0);
  const nights = total > 0 ? Math.min(MAX_NIGHTS, Math.round(total)) : DEFAULT_NIGHTS;
  const tours = TOURS.filter((t) => (addons[t] ?? 0) > 0);
  return { nights, tours };
}

export function progress(list: readonly Need[], checked: readonly string[]): { done: number; total: number } {
  const ticked = new Set(checked);
  return { done: list.filter((n) => ticked.has(n.id)).length, total: list.length };
}
