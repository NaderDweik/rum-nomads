// Showing every price in JOD, USD, EUR or SAR. Stored totals and payment stay in JOD; this only changes how amounts are shown.
// The dinar is pegged at about 1 JOD = 1.41 USD. The EUR and SAR rates are EDITABLE EXAMPLES, not live market rates.

export const CODES = ['JOD', 'USD', 'EUR', 'SAR'] as const;
export type Code = (typeof CODES)[number];
export type ForeignCode = Exclude<Code, 'JOD'>;
export type Rates = Record<ForeignCode, number>;
export type Settings = { code: Code; rates: Rates };

export const EXAMPLE_RATES: Rates = { USD: 1.41, EUR: 1.25, SAR: 5.29 };
export const DEFAULT_SETTINGS: Settings = { code: 'JOD', rates: { ...EXAMPLE_RATES } };
export const MIN_RATE = 0.01;
export const MAX_RATE = 100;

/** A rate typed by a person, e.g. "1.41" or "1,41": a number from 0.01 to 100 with up to four decimals, or null. */
export function parseRate(raw: string): number | null {
  const s = raw.trim().replace(',', '.');
  if (!/^\d+(\.\d{1,4})?$/.test(s)) return null;
  const n = Number(s);
  return n >= MIN_RATE && n <= MAX_RATE ? n : null;
}

/** Stored settings, cleaned: an unknown currency falls back to JOD, and a bad rate falls back to its example. */
export function cleanSettings(x: unknown): Settings {
  const o = x && typeof x === 'object' ? (x as Record<string, unknown>) : {};
  const code = CODES.find((c) => c === o.code) ?? 'JOD';
  const r = o.rates && typeof o.rates === 'object' ? (o.rates as Record<string, unknown>) : {};
  const rate = (c: ForeignCode): number => {
    const v = r[c];
    return typeof v === 'number' && Number.isFinite(v) && v >= MIN_RATE && v <= MAX_RATE ? v : EXAMPLE_RATES[c];
  };
  return { code, rates: { USD: rate('USD'), EUR: rate('EUR'), SAR: rate('SAR') } };
}

/** Converts an amount in JOD to the chosen currency, rounded to whole units. JOD stays as it is. */
export function convert(jod: number, code: Code, rates: Rates): number {
  if (code === 'JOD') return jod;
  return Math.round(jod * rates[code]);
}

/** Text for an amount that is stored in JOD. JOD keeps up to three decimals; other currencies are whole units. */
export function formatMoney(jod: number, s: Settings, jodLabel: string): string {
  const safe = Number.isFinite(jod) ? jod : 0;
  if (s.code === 'JOD') return `${Number(safe.toFixed(3))} ${jodLabel}`;
  return `${convert(safe, s.code, s.rates)} ${s.code}`;
}
