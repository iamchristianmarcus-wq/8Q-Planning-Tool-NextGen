import { Lock, Plus, Trash2, Unlock } from 'lucide-react';
import type { Analysis } from '../lib/engine';
import { compact } from '../lib/format';
import { quarterLabels } from '../lib/quarters';
import { newId } from '../lib/sample';
import { QUARTERS, type LineKind, type Milestone, type Plan, type PlanLine } from '../lib/types';
import { AmountInput } from './AmountInput';
import type { Confirm } from './ConfirmDialog';
import { InfoButton } from './Guide';

type Update = (fn: (p: Plan) => Plan) => void;

const SECTIONS: { kind: LineKind; title: string; hint: string; newLabel: string; topic: string }[] = [
  {
    kind: 'revenue',
    title: 'Revenue',
    hint: 'Cash from customers, when it hits the bank (not when invoiced). Excl. VAT.',
    newLabel: 'New revenue stream',
    topic: 'revenue-timing',
  },
  {
    kind: 'grant',
    title: 'Grants',
    hint: 'Non-dilutive money. Each payout in the quarter it arrives. Mark as secured only when signed.',
    newLabel: 'New grant',
    topic: 'secured-money',
  },
  {
    kind: 'funding',
    title: 'Funding',
    hint: 'Equity and loans. Mark as secured only when the money is committed.',
    newLabel: 'New funding round',
    topic: 'secured-money',
  },
  {
    kind: 'cost',
    title: 'Costs',
    hint: 'All cash out (gross burn). Salaries incl. employer costs, equipment, rent, tools. Lumpy payments in the quarter they are paid.',
    newLabel: 'New cost',
    topic: 'timing-items',
  },
];

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

export function PlanGrid({
  plan,
  analysis,
  update,
  confirm,
}: {
  plan: Plan;
  analysis: Analysis;
  update: Update;
  confirm: Confirm;
}) {
  const labels = quarterLabels(plan.start);
  const base = analysis.base.quarters;

  const setLine = (id: string, fn: (l: PlanLine) => PlanLine) =>
    update((p) => ({ ...p, lines: p.lines.map((l) => (l.id === id ? fn(l) : l)) }));
  const setMilestone = (id: string, fn: (m: Milestone) => Milestone) =>
    update((p) => ({ ...p, milestones: p.milestones.map((m) => (m.id === id ? fn(m) : m)) }));

  const addLine = (kind: LineKind, label: string) =>
    update((p) => ({
      ...p,
      lines: [
        ...p.lines,
        {
          id: newId(),
          label,
          kind,
          values: Array(QUARTERS).fill(0),
          ...(kind === 'grant' || kind === 'funding' ? { secured: false } : {}),
        },
      ],
    }));

  const removeLine = async (l: PlanLine) => {
    if (
      sum(l.values.map(Math.abs)) > 0 &&
      !(await confirm(`Delete "${l.label}" and its amounts?`, { confirmLabel: 'Delete', danger: true }))
    )
      return;
    update((p) => ({ ...p, lines: p.lines.filter((x) => x.id !== l.id) }));
  };

  const cellClass = 'px-1 py-1';
  const labelCol = 'sticky left-0 z-10 bg-white px-2 py-1';

  const totalRow = (
    title: string,
    values: number[],
    opts: {
      bold?: boolean;
      negativeRed?: boolean;
      noTotal?: boolean;
      topic?: string;
      fmt?: (v: number) => string;
    } = {},
  ) => (
    <tr className={opts.bold ? 'border-t-2 border-slate-300' : 'border-t border-slate-100'}>
      <th
        scope="row"
        className={`${labelCol} text-left text-sm ${opts.bold ? 'font-bold' : 'font-medium text-slate-600'}`}
      >
        <span className="flex items-center gap-1.5">
          {title} {opts.topic && <InfoButton topic={opts.topic} label={title} />}
        </span>
      </th>
      {values.map((v, i) => (
        <td
          key={i}
          className={`num ${cellClass} px-3 text-right text-sm ${opts.bold ? 'font-bold' : ''} ${opts.negativeRed && v < 0 ? 'bg-red-50 text-red-700' : ''}`}
        >
          {opts.fmt ? opts.fmt(v) : Math.round(v).toLocaleString('en-US')}
        </td>
      ))}
      <td className="num px-3 text-right text-sm text-slate-400">
        {opts.fmt || opts.noTotal ? '' : compact(sum(values))}
      </td>
      <td />
    </tr>
  );

  return (
    <section
      id="plan"
      style={{ scrollMarginTop: 180 }}
      className="rounded-xl border border-slate-200 bg-white shadow-sm"
    >
      <div className="flex items-baseline justify-between p-4 pb-2">
        <div>
          <h2 className="text-sm font-bold text-slate-900">The plan</h2>
          <p className="text-xs text-slate-500">
            Type amounts like 250000, 250k or 1.5m. Amounts in {plan.currency} per quarter. Lock signed inflows
            only. M1–M3 select the receipt month within each quarter.
          </p>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1100px] border-collapse">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
              <th className={`${labelCol} w-64 text-left font-semibold`} scope="col">
                Line
              </th>
              {labels.map((l) => (
                <th key={l} scope="col" className="px-3 py-2 text-right font-semibold">
                  {l}
                </th>
              ))}
              <th scope="col" className="px-3 py-2 text-right font-semibold">
                Total
              </th>
              <th className="w-16" />
            </tr>
          </thead>
          {SECTIONS.map((s) => {
            const lines = plan.lines.filter((l) => l.kind === s.kind);
            return (
              <tbody key={s.kind}>
                <tr>
                  <th colSpan={11} scope="rowgroup" className="sticky left-0 bg-slate-50 px-2 pt-3 pb-1 text-left">
                    <span className="text-xs font-bold uppercase tracking-wide text-slate-700">{s.title}</span>{' '}
                    <InfoButton topic={s.topic} label={s.title} />
                    <span className="ml-2 text-xs font-normal text-slate-500">{s.hint}</span>
                  </th>
                </tr>
                {lines.map((l) => (
                  <tr key={l.id} className="group border-t border-slate-100">
                    <th scope="row" className={labelCol}>
                      <input
                        aria-label="Line name"
                        value={l.label}
                        maxLength={80}
                        onChange={(e) => setLine(l.id, (x) => ({ ...x, label: e.target.value }))}
                        className="w-full rounded-md border border-transparent px-2 py-1 text-left text-sm font-medium hover:border-slate-200 focus:border-brand focus:outline-none"
                      />
                    </th>
                    {l.values.map((v, i) => (
                      <td key={i} className={cellClass}>
                        <AmountInput
                          label={`${l.label}, ${labels[i]}`}
                          value={v}
                          onChange={(nv) =>
                            setLine(l.id, (x) => ({
                              ...x,
                              values: x.values.map((old, j) => (j === i ? nv : old)),
                            }))
                          }
                        />
                      </td>
                    ))}
                    <td className="num px-3 text-right text-sm text-slate-500">{compact(sum(l.values))}</td>
                    <td className="px-1">
                      <div className="flex items-center justify-end gap-1">
                        {(l.kind === 'grant' || l.kind === 'funding') && (
                          <select
                            aria-label={'Receipt month for ' + l.label}
                            title="Month within each quarter"
                            value={l.receiptMonth ?? 1}
                            onChange={(e) =>
                              setLine(l.id, (x) => ({ ...x, receiptMonth: Number(e.target.value) }))
                            }
                          >
                            {[1, 2, 3].map((n) => (
                              <option key={n} value={n}>
                                M{n}
                              </option>
                            ))}
                          </select>
                        )}
                        {l.kind !== 'cost' && (
                          <button
                            onClick={() => setLine(l.id, (x) => ({ ...x, secured: !x.secured }))}
                            aria-label={(l.secured ? 'Mark uncommitted: ' : 'Mark committed: ') + l.label}
                            aria-pressed={!!l.secured}
                            title={
                              l.secured
                                ? 'Secured. Click to mark as not secured yet.'
                                : 'Not secured yet. Click to mark as secured.'
                            }
                            className={`rounded-md p-1 ${l.secured ? 'text-emerald-600 hover:bg-emerald-50' : 'text-amber-600 hover:bg-amber-50'}`}
                          >
                            {l.secured ? <Lock size={14} /> : <Unlock size={14} />}
                          </button>
                        )}
                        <button
                          onClick={() => removeLine(l)}
                          title="Delete line"
                          className="rounded-md p-1 text-slate-300 hover:bg-red-50 hover:text-red-600 group-hover:text-slate-400"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                <tr>
                  <td colSpan={11} className="sticky left-0 px-2 pb-1">
                    <button
                      disabled={plan.lines.length >= 40}
                      onClick={() => addLine(s.kind, s.newLabel)}
                      className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-brand hover:bg-brand/5"
                    >
                      <Plus size={12} /> Add {s.title.toLowerCase().replace(/s$/, '')} line
                    </button>
                  </td>
                </tr>
              </tbody>
            );
          })}
          <tbody>
            <tr>
              <th
                colSpan={11}
                scope="rowgroup"
                className="sticky left-0 bg-slate-50 px-2 pt-3 pb-1 text-left text-xs font-bold uppercase tracking-wide text-slate-700"
              >
                Results (calculated)
              </th>
            </tr>
            {totalRow(
              'Operating result (excl. funding)',
              base.map((q) => q.operatingResult),
              { topic: 'operating-result' },
            )}
            {totalRow(
              'Net cash flow',
              base.map((q) => q.netCashFlow),
              { topic: 'operating-result' },
            )}
            {totalRow(
              'Cash at end of quarter',
              base.map((q) => q.endCash),
              { bold: true, negativeRed: true, noTotal: true, topic: 'runway' },
            )}
            {totalRow(
              'Gross burn per month',
              base.map((q) => q.grossBurn),
              { noTotal: true, topic: 'burn' },
            )}
            {totalRow(
              'Net burn per month',
              base.map((q) => q.netBurn),
              {
                topic: 'burn',
                fmt: (v) => (v <= 0 ? 'cash positive' : Math.round(v).toLocaleString('en-US')),
              },
            )}
            {totalRow(
              'Months of cash at this net burn',
              base.map((q) => q.monthsOfCash),
              {
                topic: 'runway',
                fmt: (v) => (!Number.isFinite(v) ? 'not burning' : v > 24 ? '24+' : v.toFixed(1)),
              },
            )}
          </tbody>
          <tbody>
            <tr>
              <th colSpan={11} scope="rowgroup" className="sticky left-0 bg-slate-50 px-2 pt-3 pb-1 text-left">
                <span className="text-xs font-bold uppercase tracking-wide text-slate-700">Milestones</span>{' '}
                <InfoButton topic="milestones" />
                <span className="ml-2 text-xs font-normal text-slate-500">
                  Hires, product, customers. This is what the money buys.
                </span>
              </th>
            </tr>
            {plan.milestones.map((m) => (
              <tr key={m.id} className="group border-t border-slate-100 align-top">
                <th scope="row" className={labelCol}>
                  <input
                    aria-label="Milestone row name"
                    value={m.label}
                    maxLength={80}
                    onChange={(e) => setMilestone(m.id, (x) => ({ ...x, label: e.target.value }))}
                    className="w-full rounded-md border border-transparent px-2 py-1 text-left text-sm font-medium hover:border-slate-200 focus:border-brand focus:outline-none"
                  />
                </th>
                {m.values.map((v, i) => (
                  <td key={i} className={cellClass}>
                    <textarea
                      aria-label={`${m.label}, ${labels[i]}`}
                      value={v}
                      rows={2}
                      maxLength={160}
                      onChange={(e) =>
                        setMilestone(m.id, (x) => ({
                          ...x,
                          values: x.values.map((old, j) => (j === i ? e.target.value : old)),
                        }))
                      }
                      className="w-full resize-y rounded-md border border-slate-200 px-2 py-1 text-xs hover:border-slate-300 focus:border-brand focus:outline-none"
                    />
                  </td>
                ))}
                <td />
                <td className="px-1 text-right">
                  <button
                    onClick={() =>
                      update((p) => ({ ...p, milestones: p.milestones.filter((x) => x.id !== m.id) }))
                    }
                    title="Delete milestone row"
                    className="rounded-md p-1 text-slate-300 hover:bg-red-50 hover:text-red-600 group-hover:text-slate-400"
                  >
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
            <tr>
              <td colSpan={11} className="sticky left-0 px-2 pb-3">
                <button
                  disabled={plan.milestones.length >= 15}
                  onClick={() =>
                    update((p) => ({
                      ...p,
                      milestones: [
                        ...p.milestones,
                        { id: newId(), label: 'New milestone row', values: Array(QUARTERS).fill('') },
                      ],
                    }))
                  }
                  className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-brand hover:bg-brand/5"
                >
                  <Plus size={12} /> Add milestone row
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
