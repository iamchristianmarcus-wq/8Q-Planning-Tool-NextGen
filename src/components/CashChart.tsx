import type { Analysis } from '../lib/engine';
import { compact } from '../lib/format';
import { quarterLabels } from '../lib/quarters';
import type { Plan } from '../lib/types';

/** End-of-quarter cash: bars for the base plan, a line for the stress scenario. */
export function CashChart({ plan, analysis }: { plan: Plan; analysis: Analysis }) {
  const labels = quarterLabels(plan.start);
  const base = analysis.base.quarters.map((q) => q.endCash);
  const stress = analysis.scenario.quarters.map((q) => q.endCash);
  const all = [plan.openingCash, ...base, ...(analysis.scenarioActive ? stress : []), 0];
  const max = Math.max(...all);
  const min = Math.min(...all);
  const range = max - min || 1;

  const W = 560, H = 240, padL = 48, padR = 8, padT = 12, padB = 28;
  const innerW = W - padL - padR, innerH = H - padT - padB;
  const y = (v: number) => padT + ((max - v) / range) * innerH;
  const slot = innerW / 8;
  const x = (i: number) => padL + slot * i + slot / 2;
  const zero = y(0);
  const ticks = [max, (max + min) / 2, min].filter((v, i, a) => a.indexOf(v) === i);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-baseline justify-between">
        <h2 className="text-sm font-bold text-slate-900">Cash at end of each quarter</h2>
        <div className="flex gap-3 text-xs text-slate-500">
          <span className="flex items-center gap-1"><span className="inline-block h-2.5 w-2.5 rounded-sm bg-brand-dark" />Plan</span>
          {analysis.scenarioActive && <span className="flex items-center gap-1"><span className="inline-block h-0.5 w-3 bg-rose-500" />Stress</span>}
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 w-full" role="img" aria-label="Cash at end of each quarter">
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
