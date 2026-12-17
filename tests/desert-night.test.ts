import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanPref, prefAfterToggle, resolveTheme, systemTheme } from '../src/features/desert-night/logic';

test('saved choices: only "day" and "night" count, anything else means no choice', () => {
  assert.equal(cleanPref('night'), 'night');
  assert.equal(cleanPref('day'), 'day');
  for (const junk of ['Night', 'dark', '', null, undefined, 1, { theme: 'night' }, ['night']]) {
    assert.equal(cleanPref(junk), null, JSON.stringify(junk));
  }
});

test('with no saved choice the theme follows the device', () => {
  assert.equal(systemTheme(true), 'night');
  assert.equal(systemTheme(false), 'day');
  assert.equal(resolveTheme(null, true), 'night');
  assert.equal(resolveTheme(null, false), 'day');
});

test('a saved choice wins over the device setting', () => {
  assert.equal(resolveTheme('day', true), 'day');
  assert.equal(resolveTheme('night', false), 'night');
});

test('pressing the toggle switches away from the current theme', () => {
  assert.equal(prefAfterToggle('day', false), 'night');
  assert.equal(prefAfterToggle('night', true), 'day');
});

test('a toggle that matches the device setting clears the saved choice', () => {
  // Device is light; visitor turns night on. That is an explicit choice.
  assert.equal(prefAfterToggle('day', false), 'night');
  // Device is dark; visitor turns night off. Off differs from the device, so it is saved.
  assert.equal(prefAfterToggle('night', true), 'day');
  // Device is dark and the page is day-by-choice; turning night on matches the device, so nothing is stored.
  assert.equal(prefAfterToggle('day', true), null);
  // Device is light and the page is night-by-choice; turning day on matches the device.
  assert.equal(prefAfterToggle('night', false), null);
});
