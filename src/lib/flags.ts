import type { Analysis } from './engine';
import { compact, money } from './format';
import { monthLabel, quarterLabel } from './quarters';
import { QUARTERS, type Plan } from './types';

export type Severity = 'critical' | 'warning' | 'info' | 'good';

export interface Flag {
  id: string;
  severity: Severity;
  title: string;
  detail: string;
  /** Founder guide topic that explains this flag. */
  topic?: string;
}

/** Below this many months of cash, a quarter is flagged. */
export const MIN_BUFFER_MONTHS = 6;

const ORDER: Record<Severity, number> = { critical: 0, warning: 1, info: 2, good: 3 };

function raiseBy(plan: Plan, cashOutMonth: number): string {
  const lead = plan.fundraising.leadMonths;
  const startMonth = cashOutMonth - lead;
  const basis = `With a fundraising lead time of ${lead} months (your setting)`;
  return startMonth <= 0
    ? `${basis}, start investor talks now.`
    : `${basis}, start investor talks no later than ${monthLabel(plan.start, startMonth)}.`;
}

/** Deterministic "accountant notes": rules that run on every change, no AI involved. */
export function buildFlags(plan: Plan, a: Analysis): Flag[] {
  const flags: Flag[] = [];
  const { base, scenario, securedBase } = a;
  const cur = plan.currency;
  const q = (i: number) => quarterLabel(plan.start, i);
  const last = base.quarters[QUARTERS - 1];

  // 1. Cash runs out in the base plan.
  if (base.cashOutMonth !== null) {
    flags.push({
      id: 'cash-out',
      severity: 'critical',
      title: `Cash runs out in ${monthLabel(plan.start, base.cashOutMonth)}`,
      detail: `The plan is ${money(base.fundingGap, cur)} short at its lowest point. ${raiseBy(plan, base.cashOutMonth)}`,
      topic: 'raise-timing',
    });
  }

  // 2. The plan only works if unsecured money arrives.
  if (base.cashOutMonth === null && securedBase.cashOutMonth !== null) {
    const unsecured = plan.lines.filter((l) => (l.kind === 'grant' || l.kind === 'funding') && !l.secured && l.values.some((v) => v !== 0));
    const list = unsecured
      .map((l) => {
        const firstQ = l.values.findIndex((v) => v !== 0);
        const total = l.values.reduce((s, v) => s + v, 0);
        return `${l.label} (${compact(total)}, from ${q(firstQ)})`;
      })
      .join('; ');
    flags.push({
      id: 'depends-on-unsecured',
      severity: 'warning',
      title: 'The plan depends on money that is not secured yet',
      detail: `Without ${list || 'the unsecured grants and funding'}, cash runs out in ${monthLabel(plan.start, securedBase.cashOutMonth)}. ${raiseBy(plan, securedBase.cashOutMonth)}`,
      topic: 'secured-money',
    });
  }

  // 2b. Runway at today's burn vs. runway that follows the plan. Compared on secured money only,
  // because "cash / today's burn" also counts only money already in the bank.
  if (a.simpleRunway !== null && plan.openingCash > 0) {
    const out = securedBase.cashOutMonth;
    const planRunway = out ?? QUARTERS * 3;
    const simple = Math.min(a.simpleRunway, 99);
    const planText = out === null ? 'lasts through the whole plan' : `lasts ${planRunway.toFixed(1)} months`;
    if (planRunway < simple - 1) {
      flags.push({
        id: 'runway-flattered',
        severity: 'warning',
        title: "Today's burn makes your runway look longer than it is",
        detail: `Cash divided by today's net burn gives ${simple.toFixed(1)} months. With the hires and spending in your plan, and counting only secured money, cash ${planText}. Quote the plan number, not the simple one.`,
        topic: 'runway',
      });
    } else if (planRunway > simple + 1 && base.totalRevenue > 0) {
      flags.push({
        id: 'runway-extended',
        severity: 'good',
        title: 'Planned revenue extends your runway',
        detail: `At today's net burn cash lasts ${simple.toFixed(1)} months. With the revenue in your plan, and counting only secured money, cash ${planText}. Check that the revenue ramp is realistic, because the extra months depend on it.`,
        topic: 'runway',
      });
    }
  }

  // 3. Thin buffer in some quarter (only when cash does not run out outright).
  if (base.cashOutMonth === null) {
    let worst = -1;
    base.quarters.forEach((r, i) => {
      // The last quarter is covered by the horizon-end rule.
      if (i < QUARTERS - 1 && r.monthsOfCash < MIN_BUFFER_MONTHS && (worst < 0 || r.monthsOfCash < base.quarters[worst].monthsOfCash)) worst = i;
    });
    if (worst >= 0) {
      const r = base.quarters[worst];
      flags.push({
        id: 'thin-buffer',
        severity: 'warning',
        title: `Thin cash buffer at the end of ${q(worst)}`,
        detail: `${money(r.endCash, cur)} left covers ${r.monthsOfCash.toFixed(1)} months at that quarter's net burn of ${money(r.monthlyBurn, cur)}/month. Aim for at least ${MIN_BUFFER_MONTHS}.`,
        topic: 'burn',
      });
    }
  }

  // 4. End of horizon: new money needed soon after the plan ends.
  if (base.cashOutMonth === null && last.monthlyBurn > 0 && last.monthsOfCash < 12) {
    flags.push({
      id: 'horizon-end',
      severity: last.monthsOfCash < MIN_BUFFER_MONTHS ? 'warning' : 'info',
      title: `About ${last.monthsOfCash.toFixed(0)} months of cash left when the plan ends`,
      detail: `At the end of ${q(QUARTERS - 1)} your net burn is ${money(last.monthlyBurn, cur)}/month with ${money(last.endCash, cur)} in the bank. The next round or breakeven has to be planned inside this horizon.`,
      topic: 'raise-timing',
    });
  }

  // 5. Stress scenario.
  if (a.scenarioActive) {
    if (base.cashOutMonth === null && scenario.cashOutMonth !== null) {
      flags.push({
        id: 'scenario-breaks',
        severity: 'warning',
        title: `Your stress scenario breaks the plan in ${monthLabel(plan.start, scenario.cashOutMonth)}`,
        detail: `Under the scenario dials you would be ${money(scenario.fundingGap, cur)} short. Decide now what you would cut or raise if this happens.`,
        topic: 'stress-test',
      });
    } else if (scenario.cashOutMonth === null) {
      flags.push({
        id: 'scenario-survives',
        severity: 'good',
        title: 'The plan survives your stress scenario',
        detail: `Lowest cash under stress: ${money(scenario.lowestCash, cur)}.`,
        topic: 'stress-test',
      });
    }
  }

  // 6. Spending spike.
  const costs = base.quarters.map((r) => r.costs);
  const sorted = [...costs].sort((x, y) => x - y);
  const median = (sorted[3] + sorted[4]) / 2;
  const peak = costs.indexOf(Math.max(...costs));
  if (median > 0 && costs[peak] > 2 * median) {
    flags.push({
      id: 'spike',
      severity: 'info',
      title: `Spending spike in ${q(peak)}`,
      detail: `${money(costs[peak], cur)} is ${(costs[peak] / median).toFixed(1)}x a typical quarter. Check that it is timed after the money arrives and is tied to a milestone.`,
      topic: 'timing-items',
    });
  }

  // 7. Costs growing faster than revenue.
  const first = base.quarters[0];
  const costGrowth = last.costs - first.costs;
  const revenueGrowth = last.revenue - first.revenue;
  if (last.operatingResult < 0 && costGrowth > 0 && costGrowth > revenueGrowth) {
    flags.push({
      id: 'burn-growing',
      severity: 'info',
      title: 'Costs grow faster than revenue',
      detail: `From ${q(0)} to ${q(QUARTERS - 1)}, quarterly costs grow by ${money(costGrowth, cur)} and revenue by ${money(revenueGrowth, cur)}. Net burn is rising, not falling.`,
      topic: 'default-alive',
    });
  }

  // 8. No revenue at all.
  if (base.totalRevenue <= 0) {
    flags.push({
      id: 'no-revenue',
      severity: 'info',
      title: 'No revenue in the plan',
      detail: 'Investors will ask when the first customer pays. Add a revenue line, even a small one, to show the path.',
      topic: 'revenue-timing',
    });
  }

  // 9. Operating breakeven reached.
  const breakeven = base.quarters.findIndex((r, i) => i > 0 && r.revenue > 0 && r.operatingResult >= 0 && base.quarters[i - 1].operatingResult < 0);
  if (breakeven > 0) {
    flags.push({
      id: 'breakeven',
      severity: 'good',
      title: `Operating breakeven in ${q(breakeven)}`,
      detail: `Revenue and grants cover costs from ${q(breakeven)}. Net burn turns negative: the company makes money.`,
      topic: 'default-alive',
    });
  }

  return flags.sort((x, y) => ORDER[x.severity] - ORDER[y.severity]);
}
