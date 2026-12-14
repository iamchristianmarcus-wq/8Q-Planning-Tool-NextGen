import type { Plan, Task } from './types';
import { quarterLabel } from './quarters';
export const empty = (): Task => ({ owner: '', due: '', status: 'Planned', fundingId: '' });
export function closeQuarter(p: Plan, actuals: Record<string, string>, notes: string): Plan {
  const period = quarterLabel(p.start, 0);
  const rows = p.lines.map((l) => {
    const raw = actuals[l.id];
    if (!raw?.trim() || !Number.isFinite(+raw) || Math.abs(+raw) > 1e12)
      throw Error('Enter all actuals, including zeroes.');
    return { label: l.label, kind: l.kind, planned: l.values[0], actual: +raw };
  });
  const closing =
    Math.round(rows.reduce((cash, r) => cash + (r.kind === 'cost' ? -r.actual : r.actual), p.openingCash) * 100) /
    100;
  if (Math.abs(closing) > 1e12) throw Error('Balance exceeds the supported range.');
  const outcomes = p.milestones
    .filter((m) => m.values[0])
    .map((m) => {
      const t = m.tasks?.[0] ?? empty();
      return [m.label, m.values[0], t.owner, t.due, t.status].filter(Boolean).join(' · ');
    });
  return {
    ...p,
    openingCash: closing,
    start:
      p.start.quarter === 4
        ? { quarter: 1, year: p.start.year + 1 }
        : { ...p.start, quarter: p.start.quarter + 1 },
    reviews: [
      ...(p.reviews ?? []),
      { period, currency: p.currency, opening: p.openingCash, closing, notes, rows, outcomes },
    ],
    lines: p.lines.map((l) => ({ ...l, values: [...l.values.slice(1), 0] })),
    milestones: p.milestones.map((m) => ({
      ...m,
      values: [...m.values.slice(1), ''],
      tasks: [...Array.from({ length: 7 }, (_, i) => m.tasks?.[i + 1] ?? empty()), empty()],
    })),
  };
}
