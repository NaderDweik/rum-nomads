// Tent comparison rules: facts per tent, and how a visitor's selection of tents may change.
// Pure functions only. Prices and capacities come from the site's own tent list.
import { tents, type TentId } from '../../site/content';

export const TENT_IDS: readonly TentId[] = ['bedouin', 'dome', 'family', 'suite'];
export const MAX_COMPARE = 3;
export const DEFAULT_SELECTION: readonly TentId[] = ['bedouin', 'dome'];

export type Bath = 'shared' | 'private';
export type ViewKind = 'camp' | 'sky' | 'courtyard' | 'dunes';
export type Perk = 'breakfast' | 'dinner' | 'bedding' | 'telescope' | 'guide';
export type TentFacts = { sizeM2: number; bath: Bath; view: ViewKind; perks: readonly Perk[] };

// Fictional facts for the demo camp, kept in line with each tent's description on the site.
export const FACTS: Record<TentId, TentFacts> = {
  bedouin: { sizeM2: 28, bath: 'shared', view: 'camp', perks: ['breakfast', 'dinner', 'bedding'] },
  dome: { sizeM2: 24, bath: 'private', view: 'sky', perks: ['breakfast', 'bedding', 'telescope'] },
  family: { sizeM2: 46, bath: 'private', view: 'courtyard', perks: ['breakfast', 'dinner', 'bedding'] },
  suite: { sizeM2: 38, bath: 'private', view: 'dunes', perks: ['breakfast', 'dinner', 'bedding', 'guide'] },
};

/** Known, unique tent ids in the site's order, at most MAX_COMPARE of them. Anything else is dropped. */
export function cleanSelection(raw: unknown): TentId[] {
  if (!Array.isArray(raw)) return [];
  return TENT_IDS.filter((id) => raw.includes(id)).slice(0, MAX_COMPARE);
}

/** Add a tent if there is room, or remove it if it is already chosen. */
export function toggleSelection(current: readonly TentId[], id: TentId): TentId[] {
  if (current.includes(id)) return current.filter((x) => x !== id);
  if (current.length >= MAX_COMPARE) return [...current];
  return TENT_IDS.filter((x) => x === id || current.includes(x));
}

export function rateOf(id: TentId): number {
  return tents.find((t) => t.id === id)?.rate ?? Number.POSITIVE_INFINITY;
}

/** The tent with the lowest nightly rate among those chosen (first one wins a tie). */
export function cheapest(ids: readonly TentId[]): TentId | null {
  let best: TentId | null = null;
  for (const id of ids) if (best === null || rateOf(id) < rateOf(best)) best = id;
  return best;
}

/** The tent with the most floor space among those chosen (first one wins a tie). */
export function largest(ids: readonly TentId[]): TentId | null {
  let best: TentId | null = null;
  for (const id of ids) if (best === null || FACTS[id].sizeM2 > FACTS[best].sizeM2) best = id;
  return best;
}
