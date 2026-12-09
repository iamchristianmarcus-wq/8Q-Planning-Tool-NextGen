import type { Analysis } from '../lib/engine';
import { compact } from '../lib/format';
import { quarterLabels } from '../lib/quarters';
import type { Plan } from '../lib/types';

interface Inflow {
  label: string;
  amount: number;
  secured: boolean;
}

/** Grants and funding that land in each quarter, so jumps in the chart can be explained. */
function inflowsByQuarter(plan: Plan): Inflow[][] {
  return Array.from({ length: 8 }, (_, q) =>
    plan.lines
      .filter((l) => (l.kind === 'grant' || l.kind === 'funding') && (l.values[q] ?? 0) !== 0)
      .map((l) => ({ label: l.label, amount: l.values[q], secured: !!l.secured })),
  );
}

const shorten = (s: string, n = 14) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** End-of-quarter cash: bars for the plan, a dashed line for secured money only, a red line for the stress scenario. */
export function CashChart({ plan, analysis }: { plan: Plan; analysis: Analysis }) {
  const labels = quarterLabels(plan.start);
  const base = analysis.base.quarters.map((q) => q.endCash);
  const secured = analysis.securedBase.quarters.map((q) => q.endCash);
  const stress = analysis.scenario.quarters.map((q) => q.endCash);
  const showSecured = secured.some((v, i) => v !== base[i]);
  const inflows = inflowsByQuarter(plan);

  const all = [...base, ...(showSecured ? secured : []), ...(analysis.scenarioActive ? stress : []), 0];
  const max = Math.max(...all);
  const min = Math.min(...all);
  const range = max - min || 1;

  const W = 560, H = 270, padL = 48, padR = 8, padT = 40, padB = 28;
  const innerW = W - padL - padR, innerH = H - padT - padB;
  const y = (v: number) => padT + ((max - v) / range) * innerH;
  const slot = innerW / 8;
  const x = (i: number) => padL + slot * i + slot / 2;
  const zero = y(0);
  const ticks = [max, (max + min) / 2, min].filter((v, i, a) => a.indexOf(v) === i);
  let labelRow = 0;

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-bold text-slate-900">Cash at end of each quarter</h2>
        <div className="flex flex-wrap gap-3 text-xs text-slate-500">
          <span className="flex items-center gap-1"><span className="inline-block h-2.5 w-2.5 rounded-sm bg-brand-dark" />Plan</span>
          {showSecured && <span className="flex items-center gap-1"><span className="inline-block w-4 border-t-2 border-dashed border-slate-500" />Secured money only</span>}
          {analysis.scenarioActive && <span className="flex items-center gap-1"><span className="inline-block h-0.5 w-3 bg-rose-500" />Stress</span>}
          <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-full bg-amber-500" />Not secured</span>
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 w-full" role="img" aria-label="Cash at end of each quarter, with funding events">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke="#e2e8f0" />
            <text x={padL - 6} y={y(t) + 4} textAnchor="end" className="fill-slate-400 text-[10px]">{compact(t)}</text>
          </g>
        ))}
        <line x1={padL} x2={W - padR} y1={zero} y2={zero} stroke="#94a3b8" />
        {base.map((v, i) => {
          const top = Math.min(y(v), zero);
          return (
            <g key={i}>
              <rect x={x(i) - slot * 0.3} width={slot * 0.6} y={top} height={Math.max(1, Math.abs(y(v) - zero))} rx={3} className={v < 0 ? 'fill-red-500' : 'fill-brand-dark'}>
                <title>{`${labels[i]}: ${compact(v)}`}</title>
              </rect>
              <text x={x(i)} y={H - 10} textAnchor="middle" className="fill-slate-500 text-[10px]">{labels[i]}</text>
            </g>
          );
        })}
        {inflows.map((list, i) => {
          if (!list.length) return null;
          // Alternate label rows when neighbouring quarters both have inflows.
          labelRow = i > 0 && inflows[i - 1].length ? 1 - labelRow : 0;
          const first = list[0];
          const unsecured = list.some((f) => !f.secured);
          const total = list.reduce((s, f) => s + f.amount, 0);
          const ly = 12 + labelRow * 14;
          const name = list.length > 1 ? `${shorten(first.label, 10)} +${list.length - 1}` : shorten(first.label);
          return (
            <g key={`in-${i}`}>
              <title>{list.map((f) => `${f.label}: ${compact(f.amount)} (${f.secured ? 'secured' : 'not secured'})`).join('\n')}</title>
              <line x1={x(i)} x2={x(i)} y1={ly + 3} y2={Math.min(y(base[i]), zero) - 2} stroke={unsecured ? '#f59e0b' : '#10b981'} strokeDasharray="2 2" />
              <text x={x(i)} y={ly} textAnchor="middle" className={`text-[9px] font-semibold ${unsecured ? 'fill-amber-700' : 'fill-emerald-700'}`}>
                {`${name} +${compact(total)}`}
              </text>
            </g>
          );
        })}
        {showSecured && (
          <polyline points={secured.map((v, i) => `${x(i)},${y(v)}`).join(' ')} fill="none" stroke="#64748b" strokeWidth={1.5} strokeDasharray="5 4">
            <title>Secured money only</title>
          </polyline>
        )}
        {analysis.scenarioActive && (
          <>
            <polyline points={stress.map((v, i) => `${x(i)},${y(v)}`).join(' ')} fill="none" stroke="#f43f5e" strokeWidth={2} />
            {stress.map((v, i) => (
              <circle key={i} cx={x(i)} cy={y(v)} r={3} fill="#f43f5e">
                <title>{`Stress ${labels[i]}: ${compact(v)}`}</title>
              </circle>
            ))}
          </>
        )}
      </svg>
    </section>
  );
}
