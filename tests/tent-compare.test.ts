import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tents } from '../src/site/content';
import {
  DEFAULT_SELECTION,
  FACTS,
  MAX_COMPARE,
  TENT_IDS,
  cheapest,
  cleanSelection,
  largest,
  toggleSelection,
} from '../src/features/tent-compare/logic';
import { en, ar } from '../src/features/tent-compare/strings';

test('cleaning a saved selection keeps known tents, once each, in site order, at most three', () => {
  assert.deepEqual(cleanSelection(['suite', 'bedouin', 'suite', 'castle']), ['bedouin', 'suite']);
  assert.deepEqual(cleanSelection(['suite', 'family', 'dome', 'bedouin']), ['bedouin', 'dome', 'family']);
  assert.deepEqual(cleanSelection('dome'), []);
  assert.deepEqual(cleanSelection(null), []);
});

test('toggling adds in site order, removes when chosen again, and stops at three', () => {
  let sel = toggleSelection([], 'suite');
  sel = toggleSelection(sel, 'bedouin');
  assert.deepEqual(sel, ['bedouin', 'suite']);
  sel = toggleSelection(sel, 'dome');
  assert.deepEqual(sel, ['bedouin', 'dome', 'suite']);
  assert.deepEqual(toggleSelection(sel, 'family'), ['bedouin', 'dome', 'suite'], 'a fourth tent is refused');
  assert.deepEqual(toggleSelection(sel, 'dome'), ['bedouin', 'suite'], 'unticking frees a place');
  assert.ok(MAX_COMPARE === 3 && DEFAULT_SELECTION.length === 2);
});

test('the cheapest and largest tents are found among those chosen only', () => {
  // Bedouin is the cheapest overall, but it is not in this selection.
  assert.equal(cheapest(['dome', 'suite']), 'dome');
  assert.equal(cheapest(['family', 'suite', 'dome']), 'dome');
  assert.equal(largest(['bedouin', 'dome', 'suite']), 'suite');
  assert.equal(largest(['dome', 'bedouin']), 'bedouin');
  assert.equal(cheapest([]), null);
  assert.equal(largest([]), null);
});

test('every site tent has facts, and the facts match its description', () => {
  for (const t of tents) {
    const f = FACTS[t.id];
    assert.ok(f, `facts for ${t.id}`);
    assert.ok(f.sizeM2 > 0);
    assert.ok(f.perks.includes('breakfast'), `${t.id} includes breakfast`);
  }
  assert.equal(FACTS.dome.bath, 'private', 'the dome has an en-suite bathroom');
  assert.equal(FACTS.bedouin.bath, 'shared', 'the Bedouin tent uses the shared bath house');
  assert.equal(FACTS.suite.view, 'dunes', 'the suite has a terrace over the dunes');
  assert.deepEqual([...TENT_IDS].sort(), tents.map((t) => t.id).sort());
});

test('English and Arabic strings have the same keys, and the labels are filled in', () => {
  assert.deepEqual(Object.keys(ar.views).sort(), Object.keys(en.views).sort());
  assert.deepEqual(Object.keys(ar.perks).sort(), Object.keys(en.perks).sort());
  assert.deepEqual(Object.keys(ar.bath).sort(), Object.keys(en.bath).sort());
  assert.deepEqual(Object.keys(ar.rows).sort(), Object.keys(en.rows).sort());
  for (const id of TENT_IDS) {
    for (const p of FACTS[id].perks) assert.ok(ar.perks[p] && en.perks[p], `${id} perk ${p}`);
  }
});
