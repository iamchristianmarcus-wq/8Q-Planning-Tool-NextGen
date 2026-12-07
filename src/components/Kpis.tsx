import type { Analysis } from '../lib/engine';
import { compact, money, months } from '../lib/format';
import { monthLabel, quarterLabel } from '../lib/quarters';
import type { Plan, PlanResult } from '../lib/types';

function Card({ title, value, sub, tone, scenario }: { title: string; value: string; sub: string; tone: 'good' | 'warn' | 'bad' | 'neutral'; scenario?: string }) {
  const toneClass = { good: 'text-emerald-700', warn: 'text-amber-700', bad: 'text-red-700', neutral: 'text-slate-900' }[tone];
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</div>
      <div className={`num mt-1 text-2xl font-bold ${toneClass}`}>{value}</div>
      <div className="mt-1 text-xs text-slate-500">{sub}</div>
      {scenario && <div className="mt-2 rounded-md bg-rose-50 px-2 py-1 text-xs font-medium text-rose-800">Stress: {scenario}</div>}
    </div>
  );
}

const runwayText = (r: PlanResult, plan: Plan) =>
  r.cashOutMonth === null ? `Funded through ${quarterLabel(plan.start, 7)}` : `Cash out ${monthLabel(plan.start, r.cashOutMonth)}`;

const runwayTone = (m: number | null) => (m === null ? 'good' : m < 6 ? 'bad' : m < 12 ? 'warn' : 'neutral');

export function Kpis({ plan, analysis }: { plan: Plan; analysis: Analysis }) {
  const { base, scenario, securedBase, scenarioActive } = analysis;
  const c = plan.currency;
  const end = base.quarters[7];
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Card
        title="Runway"
        value={`${months(base.cashOutMonth)} mo`}
        sub={runwayText(base, plan)}
        tone={runwayTone(base.cashOutMonth)}
        scenario={scenarioActive ? `${months(scenario.cashOutMonth)} mo, ${runwayText(scenario, plan).toLowerCase()}` : undefined}
      />
      <Card
        title="Runway on secured money only"
        value={`${months(securedBase.cashOutMonth)} mo`}
        sub={securedBase.cashOutMonth === null ? 'No dependence on unsecured money' : `If unsecured grants/funding never come: ${monthLabel(plan.start, securedBase.cashOutMonth)}`}
        tone={runwayTone(securedBase.cashOutMonth)}
      />
      <Card
        title="Funding gap"
        value={base.fundingGap > 0 ? compact(base.fundingGap) : 'None'}
        sub={base.fundingGap > 0 ? `${money(base.fundingGap, c)} needed to stay above zero` : `Lowest cash: ${money(base.lowestCash, c)}`}
        tone={base.fundingGap > 0 ? 'bad' : 'good'}
        scenario={scenarioActive ? (scenario.fundingGap > 0 ? `${compact(scenario.fundingGap)} short` : 'no gap') : undefined}
      />
      <Card
        title={`Cash at end of ${quarterLabel(plan.start, 7)}`}
        value={compact(end.endCash)}
        sub={end.monthlyBurn > 0 ? `Burning ${compact(end.monthlyBurn)}/month then` : 'Operating profitably by then'}
        tone={end.endCash < 0 ? 'bad' : 'neutral'}
        scenario={scenarioActive ? compact(scenario.quarters[7].endCash) : undefined}
      />
    </div>
  );
}
