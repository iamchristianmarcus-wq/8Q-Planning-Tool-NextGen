import { describe, expect, it } from 'vitest';
import { compact, money, parseAmount } from './format';
import { monthLabel, quarterLabel } from './quarters';

describe('parseAmount', () => {
  it.each([
    ['250000', 250000],
    ['250,000', 250000],
    ['250.000', 250000],
    ['300 000', 300000],
    ['250k', 250000],
    ['1.5m', 1500000],
    ['1,5m', 1500000],
    ['2 mio', 2000000],
    ['-40k', -40000],
    ['DKK 300.000', 300000],
    ['$1.2M', 1200000],
    ['12.5', 13],
    ['', 0],
  ])('%s -> %d', (input, expected) => {
    expect(parseAmount(input)).toBe(expected);
  });

  it('rejects text', () => {
    expect(parseAmount('abc')).toBeNull();
    expect(parseAmount('1k2')).toBeNull();
  });
});

describe('formatting', () => {
  it('formats money and compact numbers', () => {
    expect(money(-1234567.4, 'DKK')).toBe('-DKK 1,234,567');
    expect(compact(1500000)).toBe('1.5M');
    expect(compact(-340000)).toBe('-340k');
    expect(compact(12500000)).toBe('12.5M');
  });

  it('labels quarters and months across year boundaries', () => {
    expect(quarterLabel({ year: 2015, quarter: 3 }, 0)).toBe('Q3 2015');
    expect(quarterLabel({ year: 2015, quarter: 3 }, 2)).toBe('Q1 2016');
    expect(monthLabel({ year: 2015, quarter: 3 }, 0)).toBe('Jul 2015');
    expect(monthLabel({ year: 2015, quarter: 3 }, 14.66)).toBe('Sep 2016');
  });
});
