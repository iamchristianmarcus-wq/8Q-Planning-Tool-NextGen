import { runwayEstimate, type Analysis } from '../lib/engine';
import { compact, money } from '../lib/format';
import { monthLabel, quarterLabel } from '../lib/quarters';
import type { Plan, PlanResult } from '../lib/types';
import { InfoButton } from './Guide';

function Card({ title, topic, value, sub, tone, scenario }: { title: string; topic: string; value: string; sub: string; tone: 'good' | 'warn' | 'bad' | 'neutral'; scenario?: string }) {
  const toneClass = { good: 'text-emerald-700', warn: 'text-amber-700', bad: 'text-red-700', neutral: 'text-slate-900' }[tone];
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">{title} <InfoButton topic={topic} label={title} /></div>
      <div className={`num mt-1 text-2xl font-bold ${toneClass}`}>{value}</div>
      <div className="mt-1 text-xs text-slate-500">{sub}</div>
      {scenario && <div className="mt-2 rounded-md bg-rose-50 px-2 py-1 text-xs font-medium text-rose-800">Stress: {scenario}</div>}
    </div>
  );
}

/** Runway value and explanation. Past the 8-quarter forecast the months are an estimate at the final quarter's net burn. */
function runway(r: PlanResult, plan: Plan): { value: string; note: string; short: string; months: number | null } {
  const e = runwayEstimate(r);
  if (!e.beyondHorizon) {
    return { value: `${e.months!.toFixed(1)} mo`, note: `Cash runs out ${monthLabel(plan.start, e.months!)}.`, short: `${e.months!.toFixed(1)} mo`, months: e.months };
  }
  const end = quarterLabel(plan.start, 7);
  if (e.months === null) {
    return { value: 'Cash positive', note: `Funded through ${end}, and not burning cash at the end of the plan.`, short: 'cash positive at end', months: null };
  }
  return {
    value: `≈${e.months.toFixed(0)} mo`,
    note: `Funded through ${end} (24 months), plus about ${e.extraMonths.toFixed(0)} more at the final quarter's net burn. Months past the forecast are an estimate.`,
    short: `≈${e.months.toFixed(0)} mo`,
    months: e.months,
  };
}

const runwayTone = (m: number | null) => (m === null ? 'good' : m < 6 ? 'bad' : m < 12 ? 'warn' : 'neutral');

export function Kpis({ plan, analysis }: { plan: Plan; analysis: Analysis }) {
  const { base, scenario, securedBase, scenarioActive, simpleRunway } = analysis;
  const c = plan.currency;
  const now = base.quarters[0];
  const plannedRw = runway(base, plan);
  const securedRw = runway(securedBase, plan);
  const stressRw = runway(scenario, plan);
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Card
        title="Expected runway"
        topic="runway"
        value={plannedRw.value}
        sub={`${plannedRw.note} Follows your planned hires, revenue and funding.`}
        tone={runwayTone(plannedRw.months)}
        scenario={scenarioActive ? stressRw.short : undefined}
      />
      <Card
        title="Runway at today's burn"
        topic="runway"
        value={plan.openingCash <= 0 ? '–' : simpleRunway === null ? 'Not burning' : `${simpleRunway.toFixed(1)} mo`}
        sub={
          plan.openingCash <= 0
            ? 'Enter cash in bank at start to see it.'
            : simpleRunway === null
              ? 'Revenue and grants cover costs today.'
              : `${compact(plan.openingCash)} cash ÷ ${compact(now.netBurn)} net burn. The simple number most founders quote.`
        }
        tone="neutral"
      />
      <Card
        title="Net burn now"
        topic="burn"
        value={now.netBurn > 0 ? `${compact(now.netBurn)}/mo` : now.netBurn===0?'Balanced':'Cash positive'}
        sub={`Gross burn ${money(now.grossBurn, c)}/mo, minus ${money(now.grossBurn - now.netBurn, c)}/mo from revenue and grants (${quarterLabel(plan.start, 0)} average).`}
        tone={now.netBurn > 0 ? 'neutral' : 'good'}
        scenario={scenarioActive ? (scenario.quarters[0].netBurn > 0 ? `${compact(scenario.quarters[0].netBurn)}/mo` : 'cash positive') : undefined}
      />
      <Card
        title="Committed runway"
        topic="secured-money"
        value={securedRw.value}
        sub={securedBase.cashOutMonth === null ? `Unsecured money is not needed within the plan. ${securedRw.note}` : `With only contracted sales and committed grants and funding, cash runs out ${monthLabel(plan.start, securedBase.cashOutMonth)}.`}
        tone={runwayTone(securedRw.months)}
      />
    </div>
  );
}
