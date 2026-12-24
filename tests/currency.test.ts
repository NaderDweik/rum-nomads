import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SETTINGS, EXAMPLE_RATES, cleanSettings, convert, formatMoney, parseRate, type Settings } from '../src/features/currency/logic';

const JD = 'JOD';
const usd: Settings = { code: 'USD', rates: { ...EXAMPLE_RATES } };

test('a rate is read with a point or a comma, and refused outside 0.01 to 100', () => {
  assert.equal(parseRate('1.41'), 1.41);
  assert.equal(parseRate('1,41'), 1.41);
  assert.equal(parseRate(' 5.2875 '), 5.2875);
  assert.equal(parseRate('0'), null);
  assert.equal(parseRate('0.001'), null);
  assert.equal(parseRate('100.01'), null);
  assert.equal(parseRate('100'), 100);
  assert.equal(parseRate('1.123456'), null, 'more than four decimals is refused');
  assert.equal(parseRate('-1'), null);
  assert.equal(parseRate('abc'), null);
  assert.equal(parseRate(''), null);
  assert.equal(parseRate('1e3'), null);
});

test('stored settings that are junk fall back to JOD and the example rates', () => {
  assert.deepEqual(cleanSettings(null), DEFAULT_SETTINGS);
  assert.deepEqual(cleanSettings('USD'), DEFAULT_SETTINGS);
  assert.deepEqual(cleanSettings({ code: 'GBP' }).code, 'JOD');
  const s = cleanSettings({ code: 'EUR', rates: { USD: 'lots', EUR: 0, SAR: 5 } });
  assert.equal(s.code, 'EUR');
  assert.equal(s.rates.USD, EXAMPLE_RATES.USD);
  assert.equal(s.rates.EUR, EXAMPLE_RATES.EUR);
  assert.equal(s.rates.SAR, 5);
});

test('the dinar is about 1.41 US dollars in the examples, and SAR follows from the dollar peg', () => {
  assert.equal(EXAMPLE_RATES.USD, 1.41);
  assert.ok(Math.abs(EXAMPLE_RATES.SAR - 1.41 * 3.75) < 0.01, 'SAR is about 1.41 x 3.75');
});

test('amounts convert to whole units, and JOD keeps its decimals', () => {
  assert.equal(convert(95, 'USD', EXAMPLE_RATES), 134);
  assert.equal(convert(240, 'SAR', EXAMPLE_RATES), 1270, '240 x 5.29 = 1269.6');
  assert.equal(convert(0, 'EUR', EXAMPLE_RATES), 0);
  assert.equal(convert(12.125, 'JOD', EXAMPLE_RATES), 12.125);
});

test('a price shows in the chosen currency, and in JOD with its label otherwise', () => {
  assert.equal(formatMoney(95, DEFAULT_SETTINGS, 'JOD'), '95 JOD');
  assert.equal(formatMoney(95, DEFAULT_SETTINGS, 'د.أ'), '95 د.أ');
  assert.equal(formatMoney(95, usd, 'د.أ'), '134 USD');
  assert.equal(formatMoney(301.5, DEFAULT_SETTINGS, 'JOD'), '301.5 JOD');
  assert.equal(formatMoney(NaN, usd, 'JOD'), '0 USD', 'a broken amount shows as zero, never NaN');
});

test('changing the rate changes every converted price, and switching back restores the JOD figure exactly', () => {
  const edited: Settings = { code: 'USD', rates: { ...EXAMPLE_RATES, USD: 1.5 } };
  assert.equal(formatMoney(95, edited, 'JOD'), '143 USD', '95 x 1.5 = 142.5, rounded up');
  const back: Settings = { code: 'JOD', rates: edited.rates };
  assert.equal(formatMoney(301.5, back, 'JOD'), '301.5 JOD', 'the stored JOD total is not changed by the currency choice');
});

test('a total is converted from its JOD sum, not by adding rounded parts', () => {
  // Three 1 JOD items: each is 1.41 USD, which would round to 1 USD and total 3. The sum converts to 4.23, shown as 4.
  assert.equal(formatMoney(1 + 1 + 1, usd, 'JOD'), '4 USD');
  assert.equal(formatMoney(60 + 60 + 35, usd, 'JOD'), '219 USD');
});
