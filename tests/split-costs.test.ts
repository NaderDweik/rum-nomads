import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_EXPENSES,
  MAX_PEOPLE,
  addExpense,
  addPerson,
  balances,
  cannotAddPerson,
  cleanLedger,
  cleanName,
  paidTotals,
  parseAmount,
  shareTotals,
  removePerson,
  settle,
  splitFils,
  totalFils,
  type Ledger,
} from '../src/features/split-costs/logic';

const people = (...names: string[]): Ledger => {
  let l: Ledger = { people: [], expenses: [] };
  for (const n of names) l = addPerson(l, n);
  return l;
};
const ids = (l: Ledger) => l.people.map((p) => p.id);
const sumOf = (m: Map<string, number>) => [...m.values()].reduce((a, b) => a + b, 0);

test('amounts are read in fils, with a comma or a point, and refused when not sensible', () => {
  assert.equal(parseAmount('12'), 12000);
  assert.equal(parseAmount('12.5'), 12500);
  assert.equal(parseAmount('12,500'), 12500);
  assert.equal(parseAmount(' 0.001 '), 1);
  assert.equal(parseAmount('10000'), 10000000);
  for (const bad of ['0', '0.000', '-3', '1.2345', '10000.001', 'abc', '', '1e3', '1 000', '1.2.3', '1,2,3']) {
    assert.equal(parseAmount(bad), null, `should refuse ${JSON.stringify(bad)}`);
  }
});

test('a cost splits into whole fils that add up exactly, with the leftover on the first shares', () => {
  assert.deepEqual(splitFils(10, 3), [4, 3, 3]);
  assert.deepEqual(splitFils(7, 1), [7]);
  assert.deepEqual(splitFils(0, 2), [0, 0]);
  for (const [t, n] of [[1000, 7], [999, 4], [12345, 8]] as const) {
    assert.equal(splitFils(t, n).reduce((a, b) => a + b, 0), t);
  }
  assert.deepEqual(splitFils(5, 0), []);
});

test('names are trimmed, collapsed and limited; duplicates ignore case', () => {
  assert.equal(cleanName('  Sara   Ali '), 'Sara Ali');
  assert.equal(cleanName('   '), null);
  assert.equal(cleanName('x'.repeat(31)), null);
  assert.equal(cleanName(12), null);
  const l = people('Sara');
  assert.equal(cannotAddPerson(l, 'SARA'), 'duplicate');
  assert.equal(cannotAddPerson(l, ''), 'invalid');
  let full = people(...Array.from({ length: MAX_PEOPLE }, (_, i) => `P${i}`));
  assert.equal(cannotAddPerson(full, 'Extra'), 'full');
  full = addPerson(full, 'Extra');
  assert.equal(full.people.length, MAX_PEOPLE, 'a ninth person is refused');
});

test('one payer, split equally, gives the right balances', () => {
  let l = people('Ali', 'Bassam');
  const [a, b] = ids(l);
  l = addExpense(l, 'Jeep', 30000, a, [a, b]);
  const bal = balances(l);
  assert.equal(bal.get(a), 15000);
  assert.equal(bal.get(b), -15000);
  assert.deepEqual(settle(bal), [{ from: b, to: a, fils: 15000 }]);
});

test('a cost shared by only some people leaves the others out', () => {
  let l = people('Ali', 'Bassam', 'Chadi');
  const [a, b, c] = ids(l);
  l = addExpense(l, 'Dinner for two', 20000, c, [a, b]);
  const bal = balances(l);
  assert.equal(bal.get(a), -10000);
  assert.equal(bal.get(b), -10000);
  assert.equal(bal.get(c), 20000);
});

test('balances always sum to zero, even when a cost cannot be split evenly', () => {
  let l = people('Ali', 'Bassam', 'Chadi');
  const [a, b, c] = ids(l);
  l = addExpense(l, 'Water', 10001, a, [a, b, c]);
  l = addExpense(l, 'Fuel', 777, b, [a, b, c]);
  l = addExpense(l, 'Tips', 5, c, [b, c]);
  assert.equal(sumOf(balances(l)), 0);
});

test('settling takes at most one payment fewer than there are people, and clears every balance', () => {
  let l = people('Ali', 'Bassam', 'Chadi', 'Dana', 'Eman');
  const [a, b, c, d, e] = ids(l);
  l = addExpense(l, 'Jeep', 50000, a, [a, b, c, d, e]);
  l = addExpense(l, 'Camp', 33000, b, [b, c, d]);
  l = addExpense(l, 'Balloon', 41000, e, [a, c, e]);
  l = addExpense(l, 'Breakfast', 9000, d, [a, b, c, d, e]);
  const bal = balances(l);
  const transfers = settle(bal);
  assert.ok(transfers.length <= l.people.length - 1, `${transfers.length} payments`);
  const after = new Map(bal);
  for (const t of transfers) {
    assert.notEqual(t.from, t.to);
    assert.ok(t.fils > 0);
    after.set(t.from, (after.get(t.from) ?? 0) + t.fils);
    after.set(t.to, (after.get(t.to) ?? 0) - t.fils);
  }
  for (const v of after.values()) assert.equal(v, 0);
});

test('the example from the page: one person pays for everyone', () => {
  let l = people('Ali', 'Bassam', 'Chadi');
  const [a, b, c] = ids(l);
  l = addExpense(l, 'Hotel', 30000, a, [a, b, c]);
  const transfers = settle(balances(l));
  assert.deepEqual(transfers.sort((x, y) => x.from.localeCompare(y.from)), [
    { from: b, to: a, fils: 10000 },
    { from: c, to: a, fils: 10000 },
  ].sort((x, y) => x.from.localeCompare(y.from)));
});

test('a cost with nobody sharing it, or paid by a stranger, is not added', () => {
  let l = people('Ali', 'Bassam');
  const [a, b] = ids(l);
  assert.equal(addExpense(l, 'Nothing', 1000, a, []), l);
  assert.equal(addExpense(l, 'Ghost', 1000, 'nobody', [a, b]), l);
  assert.equal(addExpense(l, 'Zero', 0, a, [a, b]), l);
});

test('the list of costs has a limit', () => {
  let l = people('Ali', 'Bassam');
  const [a, b] = ids(l);
  for (let i = 0; i < MAX_EXPENSES + 5; i++) l = addExpense(l, `Item ${i}`, 1000, a, [a, b]);
  assert.equal(l.expenses.length, MAX_EXPENSES);
  assert.equal(totalFils(l), MAX_EXPENSES * 1000);
});

test('removing a person removes what they paid and takes them out of every share', () => {
  let l = people('Ali', 'Bassam', 'Chadi');
  const [a, b, c] = ids(l);
  l = addExpense(l, 'Jeep', 30000, a, [a, b, c]);
  l = addExpense(l, 'Tea', 3000, c, [b, c]);
  const next = removePerson(l, c);
  assert.deepEqual(next.people.map((p) => p.id), [a, b]);
  assert.equal(next.expenses.length, 1, 'the cost Chadi paid is gone');
  assert.deepEqual(next.expenses[0].shares, [a, b]);
  assert.equal(sumOf(balances(next)), 0);
});

test('saved data from the device keeps what is valid and drops the rest', () => {
  const good = { id: 'p1', name: 'Ali' };
  const raw = {
    people: [good, { id: 'p1', name: 'Dup' }, { id: 'p2', name: '' }, { id: '', name: 'x' }, 'junk', { id: 'p3', name: 'Bassam' }],
    expenses: [
      { id: 'e1', what: 'Jeep', fils: 3000, payer: 'p1', shares: ['p1', 'p3', 'ghost', 'p1'] },
      { id: 'e2', what: 'Bad', fils: 1.5, payer: 'p1', shares: ['p1'] },
      { id: 'e3', what: 'Stranger', fils: 1000, payer: 'nobody', shares: ['p1'] },
      { id: 'e4', what: 'Nobody', fils: 1000, payer: 'p1', shares: ['ghost'] },
      { id: 'e5', what: 'Huge', fils: 99999999, payer: 'p1', shares: ['p1'] },
    ],
  };
  const l = cleanLedger(raw);
  assert.deepEqual(l.people, [good, { id: 'p3', name: 'Bassam' }]);
  assert.equal(l.expenses.length, 1);
  assert.deepEqual(l.expenses[0].shares, ['p1', 'p3']);
  assert.deepEqual(cleanLedger('nonsense'), { people: [], expenses: [] });
  assert.deepEqual(cleanLedger(null), { people: [], expenses: [] });
});

test('paid and share totals add up to the same money, and match the balances', () => {
  let l = people('Ali', 'Bassam', 'Chadi');
  const [a, b, c] = ids(l);
  l = addExpense(l, 'Jeep', 10001, a, [a, b, c]);
  l = addExpense(l, 'Tea', 4000, c, [b, c]);
  const paid = paidTotals(l);
  const share = shareTotals(l);
  assert.equal(paid.get(a), 10001);
  assert.equal(paid.get(c), 4000);
  assert.equal([...share.values()].reduce((x, y) => x + y, 0), totalFils(l));
  for (const p of l.people) assert.equal((paid.get(p.id) ?? 0) - (share.get(p.id) ?? 0), balances(l).get(p.id));
});
