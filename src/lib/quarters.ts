import type { Plan } from './types';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Label for quarter index i (0-based) of the plan, e.g. "Q3 2026". */
export function quarterLabel(start: Plan['start'], i: number): string {
  const zero = start.quarter - 1 + i;
  const year = start.year + Math.floor(zero / 4);
  return `Q${(zero % 4) + 1} ${year}`;
}

export function quarterLabels(start: Plan['start'], count = 8): string[] {
  return Array.from({ length: count }, (_, i) => quarterLabel(start, i));
}

/** Calendar month label for a (possibly fractional) month offset from plan start, e.g. "Oct 2026". */
export function monthLabel(start: Plan['start'], monthOffset: number): string {
  const zero = (start.quarter - 1) * 3 + Math.floor(monthOffset);
  const year = start.year + Math.floor(zero / 12);
  return `${MONTHS[((zero % 12) + 12) % 12]} ${year}`;
}

/** The quarter that contains today. */
export function currentQuarter(now = new Date()): Plan['start'] {
  return { year: now.getFullYear(), quarter: Math.floor(now.getMonth() / 3) + 1 };
}
