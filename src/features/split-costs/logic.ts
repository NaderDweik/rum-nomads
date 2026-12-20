// Splitting shared trip costs between friends, with who owes whom.
// Money is kept in fils (thousandths of a dinar) as whole numbers, so nothing drifts by rounding.
import { newId } from '../../site/logic';

export const MAX_PEOPLE = 8;
export const MAX_EXPENSES = 60;
export const MAX_NAME = 30;
export const MAX_WHAT = 60;
export const MAX_FILS = 10_000_000; // 10,000 JOD

export type Person = { id: string; name: string };
export type Expense = { id: string; what: string; fils: number; payer: string; shares: string[] };
export type Ledger = { people: Person[]; expenses: Expense[] };
export type Transfer = { from: string; to: string; fils: number };

/** A JOD amount typed by a person ("12", "12.5", "12,500") as fils, or null if it is not a sensible amount. */
export function parseAmount(raw: string): number | null {
  const s = raw.trim().replace(',', '.');
  if (!/^\d+(\.\d{1,3})?$/.test(s)) return null;
  const [whole, frac = ''] = s.split('.');
  const fils = Number(whole) * 1000 + Number(frac.padEnd(3, '0'));
  return fils > 0 && fils <= MAX_FILS ? fils : null;
}

/** Split an amount into n whole parts that add up exactly; the first parts take any leftover fils. */
export function splitFils(total: number, n: number): number[] {
  if (n < 1) return [];
  const base = Math.floor(total / n);
  const extra = total - base * n;
  return Array.from({ length: n }, (_, i) => base + (i < extra ? 1 : 0));
}

/** Trimmed name of 1 to MAX_NAME characters, or null. */
export function cleanName(x: unknown): string | null {
  if (typeof x !== 'string') return null;
  const s = x.replace(/\s+/g, ' ').trim();
  return s.length >= 1 && s.length <= MAX_NAME ? s : null;
}

/** Why a name cannot be added to the group, or null if it can. */
export function cannotAddPerson(l: Ledger, raw: string): 'invalid' | 'full' | 'duplicate' | null {
  const name = cleanName(raw);
  if (!name) return 'invalid';
  if (l.people.length >= MAX_PEOPLE) return 'full';
  if (l.people.some((p) => p.name.toLowerCase() === name.toLowerCase())) return 'duplicate';
  return null;
}

export function addPerson(l: Ledger, raw: string): Ledger {
  const name = cleanName(raw);
  if (!name || cannotAddPerson(l, raw)) return l;
  return { ...l, people: [...l.people, { id: newId(), name }] };
}

/** Removing a person also removes the costs they paid, and takes them out of every share. */
export function removePerson(l: Ledger, id: string): Ledger {
  return {
    people: l.people.filter((p) => p.id !== id),
    expenses: l.expenses
      .filter((e) => e.payer !== id)
      .map((e) => ({ ...e, shares: e.shares.filter((s) => s !== id) }))
      .filter((e) => e.shares.length > 0),
  };
}

export function addExpense(l: Ledger, what: string, fils: number, payer: string, shares: string[]): Ledger {
  const sharers = l.people.map((p) => p.id).filter((id) => shares.includes(id));
  const valid = l.people.some((p) => p.id === payer) && sharers.length > 0 && fils > 0 && fils <= MAX_FILS;
  if (!valid || l.expenses.length >= MAX_EXPENSES) return l;
  const cleanWhat = (what.replace(/\s+/g, ' ').trim() || '').slice(0, MAX_WHAT);
  return { ...l, expenses: [...l.expenses, { id: newId(), what: cleanWhat, fils, payer, shares: sharers }] };
}

export function removeExpense(l: Ledger, id: string): Ledger {
  return { ...l, expenses: l.expenses.filter((e) => e.id !== id) };
}

/** Each person's net position: positive means the group owes them, negative means they owe the group. */
export function balances(l: Ledger): Map<string, number> {
  const bal = new Map<string, number>(l.people.map((p) => [p.id, 0]));
  for (const e of l.expenses) {
    const sharers = l.people.filter((p) => e.shares.includes(p.id));
    if (!bal.has(e.payer) || sharers.length === 0) continue;
    bal.set(e.payer, (bal.get(e.payer) ?? 0) + e.fils);
    const parts = splitFils(e.fils, sharers.length);
    sharers.forEach((p, i) => bal.set(p.id, (bal.get(p.id) ?? 0) - parts[i]));
  }
  return bal;
}

/** What each person has paid out, in fils. */
export function paidTotals(l: Ledger): Map<string, number> {
  const paid = new Map<string, number>(l.people.map((p) => [p.id, 0]));
  for (const e of l.expenses) if (paid.has(e.payer)) paid.set(e.payer, (paid.get(e.payer) ?? 0) + e.fils);
  return paid;
}

/** What each person's share of the costs comes to, in fils. */
export function shareTotals(l: Ledger): Map<string, number> {
  const share = new Map<string, number>(l.people.map((p) => [p.id, 0]));
  for (const e of l.expenses) {
    const sharers = l.people.filter((p) => e.shares.includes(p.id));
    const parts = splitFils(e.fils, sharers.length);
    sharers.forEach((p, i) => share.set(p.id, (share.get(p.id) ?? 0) + parts[i]));
  }
  return share;
}

/** The fewest simple transfers that settle the balances: the largest debtor pays the largest creditor, and so on. */
export function settle(bal: Map<string, number>): Transfer[] {
  const creditors = [...bal].filter(([, v]) => v > 0).map(([id, v]) => ({ id, v }));
  const debtors = [...bal].filter(([, v]) => v < 0).map(([id, v]) => ({ id, v: -v }));
  const byAmount = (a: { id: string; v: number }, b: { id: string; v: number }) => b.v - a.v || a.id.localeCompare(b.id);
  creditors.sort(byAmount);
  debtors.sort(byAmount);
  const out: Transfer[] = [];
  let i = 0;
  let j = 0;
  while (i < creditors.length && j < debtors.length) {
    const amt = Math.min(creditors[i].v, debtors[j].v);
    out.push({ from: debtors[j].id, to: creditors[i].id, fils: amt });
    creditors[i].v -= amt;
    debtors[j].v -= amt;
    if (creditors[i].v === 0) i++;
    if (debtors[j].v === 0) j++;
  }
  return out;
}

export function totalFils(l: Ledger): number {
  return l.expenses.reduce((sum, e) => sum + e.fils, 0);
}

/** Saved data from the device, with anything malformed dropped. */
export function cleanLedger(raw: unknown): Ledger {
  const empty: Ledger = { people: [], expenses: [] };
  if (!raw || typeof raw !== 'object') return empty;
  const r = raw as { people?: unknown; expenses?: unknown };
  const people: Person[] = [];
  const ids = new Set<string>();
  if (Array.isArray(r.people)) {
    for (const p of r.people) {
      if (!p || typeof p !== 'object') continue;
      const id = (p as Person).id;
      const name = cleanName((p as Person).name);
      if (typeof id !== 'string' || id === '' || ids.has(id) || !name || people.length >= MAX_PEOPLE) continue;
      ids.add(id);
      people.push({ id, name });
    }
  }
  const expenses: Expense[] = [];
  if (Array.isArray(r.expenses)) {
    for (const e of r.expenses) {
      if (!e || typeof e !== 'object') continue;
      const x = e as Expense;
      const shares = Array.isArray(x.shares) ? [...new Set(x.shares)].filter((s) => typeof s === 'string' && ids.has(s)) : [];
      if (typeof x.id !== 'string' || x.id === '' || !ids.has(x.payer) || shares.length === 0) continue;
      if (!Number.isInteger(x.fils) || x.fils < 1 || x.fils > MAX_FILS) continue;
      if (expenses.length >= MAX_EXPENSES) break;
      expenses.push({ id: x.id, what: typeof x.what === 'string' ? x.what.slice(0, MAX_WHAT) : '', fils: x.fils, payer: x.payer, shares });
    }
  }
  return { people, expenses };
}
