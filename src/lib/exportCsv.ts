import type { Analysis } from './engine';
import { quarterLabels } from './quarters';
import type { Plan } from './types';

const cell = (v: string | number) => {
  const s = String(v);
  // Quote, and neutralise leading characters that spreadsheets treat as formulas.
  const safe = /^[=+\-@\t\r]/.test(s) && typeof v === 'string' ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

/** The plan in the classic 8Q layout, as CSV that opens in Excel, Numbers and Google Sheets. */
export function planRows(plan: Plan, a: Analysis) {
  const labels = quarterLabels(plan.start);
  const rows: (string | number)[][] = [];
  rows.push([`${plan.company}: 8-quarter operating plan (${plan.currency})`]);
  rows.push(['', ...labels, 'Total']);
  const kinds = [
    ['revenue', 'Revenue'],
    ['grant', 'Grants'],
    ['funding', 'Funding'],
    ['cost', 'Costs'],
  ] as const;
  for (const [kind, title] of kinds) {
    rows.push([title]);
    for (const l of plan.lines.filter((x) => x.kind === kind)) {
      const name = kind !== 'cost' ? `${l.label} (${l.secured ? 'secured' : 'not secured'})` : l.label;
      rows.push([name, ...l.values.map(Math.round), Math.round(l.values.reduce((s, v) => s + v, 0))]);
    }
  }
  rows.push(['Totals']);
  rows.push(['Opening cash', Math.round(plan.openingCash)]);
  rows.push(['Operating result (excl. funding)', ...a.base.quarters.map((q) => Math.round(q.operatingResult))]);
  rows.push(['Cash at end of quarter', ...a.base.quarters.map((q) => Math.round(q.endCash))]);
  rows.push(['Milestones']);
  for (const m of plan.milestones) rows.push([m.label, ...m.values]);
  rows.push(['Key assumptions']);
  for (const line of plan.assumptions.split('\n').filter(Boolean)) rows.push([line]);
  return rows;
}
export function planToCsv(plan: Plan, a: Analysis) {
  return planRows(plan, a)
    .map((r) => r.map(cell).join(','))
    .join('\r\n');
}
