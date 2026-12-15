// Places around Wadi Rum: where they sit on the illustration, how far they are, and which of our tours go there.
// DISTANCES AND DRIVE TIMES ARE APPROXIMATE TYPICAL VALUES by track from Wadi Rum Village, rounded to the nearest 5 minutes. Tracks change with the season and the sand.
import type { TourId } from '../../site/content';

export type PlaceId = 'village' | 'camp' | 'dunes' | 'khazali' | 'lawrence' | 'umm-fruth' | 'burdah' | 'dami' | 'aqaba' | 'amman';
export type Filter = 'all' | TourId;

export type Place = {
  id: PlaceId;
  /** Approximate distance from Wadi Rum Village, km. */
  km: number;
  /** Approximate drive from Wadi Rum Village, minutes. */
  min: number;
  /** Position on the illustration, in a 800 by 480 box with north at the top. Not to scale. Aqaba lies south-west, Amman north, Jebel Umm ad Dami south. */
  x: number;
  y: number;
  tours: TourId[];
  /** Off the illustration: towns on the paved road. */
  off?: boolean;
};

export const VIEW = { w: 800, h: 480 };

export const PLACES: Place[] = [
  { id: 'village', km: 0, min: 0, x: 400, y: 260, tours: ['balloon'] },
  { id: 'camp', km: 6, min: 20, x: 470, y: 190, tours: ['jeep', 'camel'] },
  { id: 'dunes', km: 7, min: 20, x: 560, y: 300, tours: ['camel', 'balloon'] },
  { id: 'khazali', km: 3, min: 10, x: 330, y: 330, tours: ['jeep'] },
  { id: 'lawrence', km: 5, min: 15, x: 250, y: 215, tours: ['jeep'] },
  { id: 'umm-fruth', km: 12, min: 35, x: 430, y: 390, tours: ['jeep'] },
  { id: 'burdah', km: 25, min: 60, x: 640, y: 110, tours: ['jeep'] },
  { id: 'dami', km: 40, min: 90, x: 680, y: 420, tours: [] },
  { id: 'aqaba', km: 60, min: 60, x: 40, y: 440, tours: [], off: true },
  { id: 'amman', km: 320, min: 240, x: 430, y: 40, tours: [], off: true },
];

export const TOURS: TourId[] = ['jeep', 'camel', 'balloon'];

export function placeById(id: string): Place | undefined {
  return PLACES.find((p) => p.id === id);
}

/** Places on the map for a tour filter, or all of them. Off-map towns are only listed under "all". */
export function placesFor(filter: Filter): Place[] {
  if (filter === 'all') return PLACES;
  return PLACES.filter((p) => p.tours.includes(filter));
}

/** Round to the nearest five minutes, so no one reads a false precision into a rough number. */
export function roundMinutes(min: number): number {
  return Math.round(min / 5) * 5;
}

/** Hour and minute text for a drive time, e.g. 25 -> "25 min", 70 -> "1 h 10 min". */
export function minutesLabel(min: number, unit: { h: (n: number) => string; m: (n: number) => string; hm: (h: number, m: number) => string }): string {
  const r = roundMinutes(min);
  if (r < 60) return unit.m(r);
  const h = Math.floor(r / 60);
  const m = r % 60;
  return m === 0 ? unit.h(h) : unit.hm(h, m);
}

/** Whether a place sits inside the drawing box. */
export function inBox(p: Place): boolean {
  return p.x >= 0 && p.x <= VIEW.w && p.y >= 0 && p.y <= VIEW.h;
}
