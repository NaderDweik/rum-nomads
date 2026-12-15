import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanMessage, layoutFor, MAX_MESSAGE, wrap } from '../src/features/star-postcard/logic';

// A fake measure: every character is 10 units wide, so widths are easy to reason about.
const measure = (s: string) => s.length * 10;

test('a message is trimmed, has no control characters or line breaks, and stops at 140 characters', () => {
  assert.equal(cleanMessage('  hello\n\tthere  '), 'hello there');
  assert.equal(cleanMessage('a\u0007b\u0000c'), 'a b c');
  assert.equal(cleanMessage('x'.repeat(300)).length, MAX_MESSAGE);
  assert.equal(cleanMessage(null), '');
  assert.equal(cleanMessage(42), '');
});

test('the message is cut at 140 and never ends in a space', () => {
  const text = `${'word '.repeat(40)}end`;
  const got = cleanMessage(text);
  assert.ok(got.length <= MAX_MESSAGE);
  assert.equal(got, got.trim());
});

test('words wrap at the line width and keep their order', () => {
  const lines = wrap('one two three four', 110, measure, 10);
  assert.deepEqual(lines, ['one two', 'three four']);
  assert.ok(lines.every((l) => measure(l) <= 110));
});

test('text longer than the allowed lines ends with an ellipsis that still fits', () => {
  const lines = wrap('a b c d e f g h i j k l', 50, measure, 2);
  assert.equal(lines.length, 2);
  assert.ok(lines[1].endsWith('…'));
  assert.ok(lines.every((l) => measure(l) <= 50), 'the ellipsis is counted in the width');
});

test('one very long word is broken across lines and nothing is lost', () => {
  const lines = wrap('abcdefghijklmnop', 40, measure, 10);
  assert.equal(lines.join(''), 'abcdefghijklmnop');
  assert.ok(lines.every((l) => measure(l) <= 40));
});

test('empty text gives no lines', () => {
  assert.deepEqual(wrap('   ', 100, measure, 3), []);
});

test('the Arabic card keeps the sky chart in its own orientation, on the other side of the text', () => {
  const en = layoutFor('en');
  const ar = layoutFor('ar');
  assert.equal(en.rtl, false);
  assert.equal(ar.rtl, true);
  assert.ok(en.sky.cx > en.textX, 'English: sky on the right');
  assert.ok(ar.sky.cx < ar.textX, 'Arabic: sky on the left');
  assert.equal(en.sky.r, ar.sky.r, 'same size in both languages');
});
