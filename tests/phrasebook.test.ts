import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CATS,
  MAX_QUERY,
  MAX_SAVED,
  PHRASES,
  cleanQuery,
  cleanSaved,
  filterPhrases,
  matches,
  normalize,
  toggleSaved,
} from '../src/features/phrasebook/logic';

const ids = (list: { id: string }[]) => list.map((p) => p.id);
const none = new Set<string>();
const byId = (id: string) => {
  const p = PHRASES.find((x) => x.id === id);
  assert.ok(p, `missing phrase ${id}`);
  return p;
};

test('every phrase is complete, has a unique id, and is in a known category', () => {
  const seen = new Set<string>();
  for (const p of PHRASES) {
    assert.ok(!seen.has(p.id), `duplicate id ${p.id}`);
    seen.add(p.id);
    for (const v of [p.ar, p.roman, p.en, p.enWhen, p.arMeaning, p.arWhen]) assert.ok(v.trim().length > 0, `empty field in ${p.id}`);
    assert.match(p.ar, /[؀-ۿ]/, `${p.id} has no Arabic letters`);
    assert.doesNotMatch(p.roman, /[؀-ۿ]/, `${p.id} transliteration has Arabic`);
    assert.ok(CATS.includes(p.cat));
  }
  for (const c of CATS) assert.ok(PHRASES.some((p) => p.cat === c), `no phrase in ${c}`);
});

test('search ignores harakat, the tatweel stroke and the forms of alef', () => {
  assert.equal(normalize('شُكْرًا'), 'شكرا');
  assert.equal(normalize('أهلـين'), 'اهلين');
  assert.equal(normalize('إلى الصحراء'), 'الي الصحراء', 'alef maqsura is read as ya, the same on both sides');
  assert.ok(matches(byId('shukran'), 'شكرا'), 'plain spelling finds the vowelled phrase');
  assert.ok(matches(byId('ahlain'), 'اهلين'), 'hamza-less spelling finds أهلين');
  assert.ok(matches(byId('ahlain'), 'أهلـين'), 'tatweel does not block a match');
});

test('English search is case-blind and finds the transliteration and meaning', () => {
  assert.ok(matches(byId('yalla'), 'YALLA'));
  assert.ok(matches(byId('bidi-shay'), 'tea'));
  assert.ok(matches(byId('qeddesh'), 'how much'));
  assert.ok(!matches(byId('qeddesh'), 'toilet'));
});

test('a search can find the Arabic meaning, not just the phrase', () => {
  assert.ok(matches(byId('gahwa-sada'), 'السكر'));
});

test('an empty or spaced-out search shows everything; a nonsense one shows nothing', () => {
  assert.equal(filterPhrases(PHRASES, { cat: 'all', query: '   ', savedOnly: false }, none).length, PHRASES.length);
  assert.equal(filterPhrases(PHRASES, { cat: 'all', query: 'zzqxv', savedOnly: false }, none).length, 0);
  assert.ok(matches(byId('yalla'), '  yalla   '), 'extra spaces are ignored');
});

test('the query is trimmed and capped', () => {
  assert.equal(cleanQuery('  tea  '), 'tea');
  assert.equal(cleanQuery('a'.repeat(200)).length, MAX_QUERY);
  assert.equal(cleanQuery(42), '');
  assert.equal(cleanQuery(null), '');
});

test('a category filter shows only that category, and combines with the search', () => {
  const desert = filterPhrases(PHRASES, { cat: 'desert', query: '', savedOnly: false }, none);
  assert.ok(desert.length > 0);
  assert.ok(desert.every((p) => p.cat === 'desert'));
  assert.deepEqual(ids(filterPhrases(PHRASES, { cat: 'desert', query: 'tea', savedOnly: false }, none)), []);
  assert.deepEqual(ids(filterPhrases(PHRASES, { cat: 'tea', query: 'tea', savedOnly: false }, none)), ['bidi-shay']);
});

test('saved only shows the saved phrases, and works with a category', () => {
  const saved = new Set(['yalla', 'shukran', 'kifaya']);
  assert.deepEqual(ids(filterPhrases(PHRASES, { cat: 'all', query: '', savedOnly: true }, saved)).sort(), ['kifaya', 'shukran', 'yalla']);
  assert.deepEqual(ids(filterPhrases(PHRASES, { cat: 'desert', query: '', savedOnly: true }, saved)), ['yalla']);
  assert.deepEqual(filterPhrases(PHRASES, { cat: 'all', query: '', savedOnly: true }, none), []);
});

test('saved ids are cleaned: unknown and repeated ids go, and the list is capped', () => {
  assert.deepEqual(cleanSaved(['yalla', 'nope', 'yalla', 7, 'shukran']), ['yalla', 'shukran']);
  assert.deepEqual(cleanSaved('yalla'), []);
  assert.deepEqual(cleanSaved(null), []);
  const known = Array.from({ length: 100 }, (_, i) => `p${i}`);
  assert.equal(cleanSaved(known, known).length, MAX_SAVED);
});

test('toggling a phrase adds it, removes it again, and keeps only the newest when full', () => {
  assert.deepEqual(toggleSaved([], 'yalla'), ['yalla']);
  assert.deepEqual(toggleSaved(['yalla', 'shukran'], 'yalla'), ['shukran']);
  const full = Array.from({ length: MAX_SAVED }, (_, i) => `p${i}`);
  const next = toggleSaved(full, 'new');
  assert.equal(next.length, MAX_SAVED);
  assert.equal(next[next.length - 1], 'new');
  assert.equal(next[0], 'p1', 'the oldest one drops off');
});
