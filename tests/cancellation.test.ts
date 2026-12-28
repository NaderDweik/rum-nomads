import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bookingOf, darkerDates, daysUntil, refundAmount, refundPercent, sampleBooking } from '../src/features/cancellation/logic';
import { addDays, isSoldOut, nightsList, quote, type TripStay } from '../src/site/logic';

const TODAY = '2026-12-15';

test('the refund share steps down at 30, 14 and 7 days, with no refund after that', () => {
  assert.equal(refundPercent(60), 100);
  assert.equal(refundPercent(30), 100);
  assert.equal(refundPercent(29), 50);
  assert.equal(refundPercent(14), 50);
  assert.equal(refundPercent(13), 25);
  assert.equal(refundPercent(7), 25);
  assert.equal(refundPercent(6), 0);
  assert.equal(refundPercent(-3), 0, 'a trip that has started gets nothing back');
});

test('money rounds down to whole units, never up', () => {
  assert.equal(refundAmount(99, 14), 49);
  assert.equal(refundAmount(100, 10), 25);
  assert.equal(refundAmount(100, 40), 100);
  assert.equal(refundAmount(100, 2), 0);
});

test('days left counts whole days from the chosen day to check-in', () => {
  assert.equal(daysUntil('2027-01-04', TODAY), 20);
  assert.equal(daysUntil(TODAY, TODAY), 0);
  assert.ok(daysUntil('2026-12-01', TODAY) < 0);
});

const stay = (over: Partial<TripStay>): TripStay => ({ id: 'a', tent: 'dome', from: '2027-01-04', to: '2027-01-06', guests: 2, nights: 2, total: 200, ...over });

test('the saved trip becomes one booking from the first check-in to the last check-out', () => {
  const b = bookingOf([stay({ from: '2027-02-10', to: '2027-02-12', nights: 2, total: 300 }), stay({ id: 'b', from: '2027-01-04', to: '2027-01-05', nights: 1, total: 100, tent: 'suite' })], { jeep: 1, camel: 0, balloon: 0 });
  assert.ok(b);
  assert.equal(b.checkIn, '2027-01-04');
  assert.equal(b.checkOut, '2027-02-12');
  assert.equal(b.nights, 3);
  assert.equal(b.tent, 'dome', 'the first stay sets the tent used for the moon check');
  assert.ok(b.total > 400, 'tours are part of what a cancellation can return');
});

test('no saved stay gives no booking, and the sample is always in the future', () => {
  assert.equal(bookingOf([], { jeep: 0, camel: 0, balloon: 0 }), null);
  const s = sampleBooking(TODAY);
  assert.equal(s.checkIn, '2027-01-04');
  assert.equal(s.nights, 2);
  assert.equal(s.total, quote('bedouin', s.checkIn, s.checkOut).total);
});

test('a darker date keeps the same nights, is never in the past, and skips sold-out nights', () => {
  const from = '2027-01-20';
  const to = '2027-01-22';
  const alt = darkerDates(from, to, TODAY, 'bedouin');
  if (alt) {
    assert.equal(nightsList(alt.from, alt.to).length, 2, 'same length of stay');
    assert.ok(alt.from >= TODAY);
    assert.ok(Math.abs(daysUntil(alt.from, from)) <= 10, 'within 10 days');
    assert.ok(alt.gain >= 0);
    assert.ok(nightsList(alt.from, alt.to).every((d) => !isSoldOut('bedouin', d)), 'nothing sold out in the new dates');
  }
});

test('a stay that already starts tomorrow is not moved to a date in the past', () => {
  const alt = darkerDates(addDays(TODAY, 1), addDays(TODAY, 3), TODAY, 'dome');
  if (alt) assert.ok(alt.from >= TODAY);
});

test('an empty or one-night-zero stay has no darker date', () => {
  assert.equal(darkerDates('2027-01-04', '2027-01-04', TODAY, 'dome'), null);
});
