import type { Currency } from './types';

/** Full amount with currency, e.g. "DKK 1,250,000". */
export function money(value: number, currency: Currency): string {
  if (!Number.isFinite(value)) return '–';
  const sign = value < 0 ? '-' : '';
  return `${sign}${currency} ${Math.round(Math.abs(value)).toLocaleString('en-US')}`;
}

/** Compact amount, e.g. "1.25M", "-340k". */
export function compact(value: number): string {
  if (!Number.isFinite(value)) return '–';
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1e9) return `${sign}${trim(abs / 1e9)}B`;
  if (abs >= 1e6) return `${sign}${trim(abs / 1e6)}M`;
  if (abs >= 1e3) return `${sign}${trim(abs / 1e3)}k`;
  return `${sign}${Math.round(abs)}`;
}

function trim(n: number): string {
  return n >= 100 ? n.toFixed(0) : n >= 10 ? n.toFixed(1).replace(/\.0$/, '') : n.toFixed(2).replace(/\.?0+$/, '');
}

export function months(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '24+';
  return value.toFixed(1);
}

/**
 * Parse what founders type into an amount cell:
 * "250000", "250,000", "250k", "1.5m", "1,5m", "-40k", "DKK 300 000".
 * Returns null when the text is not a number.
 */
export function parseAmount(input: string): number | null {
  const s = input
    .trim()
    .toLowerCase()
    .replace(/\b(dkk|eur|usd|sek|nok|gbp|kr\.?)|[$€£]/g, '')
    .replace(/\s+/g, '');
  if (s === '') return 0;
  const match = s.match(/^(-?)([\d.,]+)(k|m|mio|b|bn)?$/);
  if (!match) return null;
  const [, sign, digits, suffix] = match;
  let numeric = digits;
  if (/^\d{1,3}([.,]\d{3})+$/.test(digits)) {
    // Thousands separators only: "250,000" or "250.000".
    numeric = digits.replace(/[.,]/g, '');
  } else if (/^\d*,\d+$/.test(digits)) {
    // Decimal comma: "1,5".
    numeric = digits.replace(',', '.');
  } else {
    numeric = digits.replace(/,/g, '');
  }
  const n = Number(numeric);
  if (!Number.isFinite(n)) return null;
  const mult = suffix === 'k' ? 1e3 : suffix === 'm' || suffix === 'mio' ? 1e6 : suffix === 'b' || suffix === 'bn' ? 1e9 : 1;
  return Math.round((sign ? -1 : 1) * n * mult);
}
