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
  /** What to do about it, in one sentence. */
  action?: string;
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
      action:
        'List three ways to close the gap (raise, cut, bring revenue forward) and book the first investor meetings this month.',
    });
  }

  // 2. The plan only works if unsecured money arrives.
  if (base.cashOutMonth === null && securedBase.cashOutMonth !== null) {
    const unsecured = plan.lines.filter((l) => l.kind !== 'cost' && !l.secured && l.values.some((v) => v !== 0));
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
      detail: `Without ${list || 'uncommitted inflows'}, cash runs out in ${monthLabel(plan.start, securedBase.cashOutMonth)}. ${raiseBy(plan, securedBase.cashOutMonth)}`,
      topic: 'secured-money',
      action:
        'Put the start date for investor talks in your calendar, and write down plan B: what you cut, and when, if the money is late.',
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
        action: 'Use the plan runway when you talk to investors and your board.',
      });
    } else if (planRunway > simple + 1 && base.totalRevenue > 0) {
      flags.push({
        id: 'runway-extended',
        severity: 'good',
        title: 'Planned revenue extends your runway',
        detail: `At today's net burn cash lasts ${simple.toFixed(1)} months. With committed inflows, cash ${planText}. Check when those payments are due.`,
        topic: 'runway',
        action: 'Set the stress dial "Revenue arrives later" to one quarter and check that the plan still holds.',
      });
    }
  }

  // 3. Thin buffer in some quarter (only when cash does not run out outright).
  if (base.cashOutMonth === null) {
    let worst = -1;
    base.quarters.forEach((r, i) => {
      // The last quarter is covered by the horizon-end rule.
      if (
        i < QUARTERS - 1 &&
        r.monthsOfCash < MIN_BUFFER_MONTHS &&
        (worst < 0 || r.monthsOfCash < base.quarters[worst].monthsOfCash)
      )
        worst = i;
    });
    if (worst >= 0) {
      const r = base.quarters[worst];
      flags.push({
        id: 'thin-buffer',
        severity: 'warning',
        title: `Thin cash buffer at the end of ${q(worst)}`,
        detail: `${money(r.endCash, cur)} left covers ${r.monthsOfCash.toFixed(1)} months at that quarter's net burn of ${money(r.monthlyBurn, cur)}/month. Aim for at least ${MIN_BUFFER_MONTHS}.`,
        topic: 'burn',
        action:
          'Move a cost later, or bring cash forward (a grant tranche, customer pre-payment), so this quarter ends with at least six months of cash.',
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
      action:
        'Decide now which comes first after this plan: the next round or break-even, and add it to the milestones.',
    });
  }

  // 5. Stress scenario.
  if (a.scenarioActive) {
    if (base.cashOutMonth === null && scenario.cashOutMonth !== null) {
      flags.push({
        id: 'scenario-breaks',
        severity: 'warning',
        title: `Your stress scenario breaks the plan in ${monthLabel(plan.start, scenario.cashOutMonth)}`,
        detail: `Under the scenario dials you would be ${money(scenario.fundingGap, cur)} short.`,
        topic: 'stress-test',
        action:
          'Write down the cuts you would make and the trigger that starts them, for example revenue 20% below plan for one quarter.',
      });
    } else if (scenario.cashOutMonth === null) {
      flags.push({
        id: 'scenario-survives',
        severity: 'good',
        title: 'The plan survives your stress scenario',
        detail: `Lowest quarter-end cash under stress: ${money(scenario.lowestCash, cur)}.`,
        topic: 'stress-test',
      });
    }
  }

  // 6. Spending spike in one cost line, with what it buys.
  const spike = findSpike(plan);
  if (spike) {
    const { line, q: sq, ratio } = spike;
    const buys = plan.milestones
      .filter((m) => m.values[sq]?.trim())
      .map((m) => `${m.label}: ${m.values[sq].trim()}`);
    const unfunded = securedBase.quarters[sq].endCash < 0;
    flags.push({
      id: 'spike',
      severity: 'info',
      title: `${line.label} jumps in ${q(sq)}`,
      detail:
        `${money(line.values[sq], cur)} is ${ratio.toFixed(1)}x its usual level. ` +
        (buys.length
          ? `Milestones that quarter: ${buys.join('; ')}.`
          : `No milestone is written for ${q(sq)}, so the plan does not say what this buys.`) +
        (unfunded ? ' Check the timing of all uncommitted inflows.' : ''),
      topic: 'milestones',
      action: buys.length
        ? 'Check that these milestones justify the spend, and that the money arrives before the bill.'
        : `Add a milestone in ${q(sq)} that says what this spending buys, or move the cost.`,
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
      action: 'Check each new hire and cost against a milestone; drop what does not move one.',
    });
  }

  // 8. No revenue at all.
  if (base.totalRevenue <= 0) {
    flags.push({
      id: 'no-revenue',
      severity: 'info',
      title: 'No revenue in the plan',
      detail:
        'Investors will ask when the first customer pays. Add a revenue line, even a small one, to show the path.',
      topic: 'revenue-timing',
      action: 'Add your first paying customer, in the quarter the cash lands.',
    });
  }

  const sustainable = base.quarters.findIndex(
    (_, i) => i < 7 && base.quarters.slice(i).every((x) => x.revenue > 0 && x.revenue >= x.costs),
  );
  const once = base.quarters.findIndex((x) => x.costs > 0 && x.operatingResult >= 0);
  if (sustainable >= 0)
    flags.push({
      id: 'breakeven',
      severity: 'good',
      title: 'Revenue covers costs from ' + q(sustainable),
      detail:
        'Projected customer receipts cover costs through the remaining forecast for at least two quarters. Check for earlier cash gaps.',
      topic: 'default-alive',
    });
  if (once >= 0 && (sustainable < 0 || once < sustainable))
    flags.push({
      id: 'temporary',
      severity: 'info',
      title: 'Costs covered in ' + q(once),
      detail:
        'This may rely on grants or a single strong quarter. Sustained customer-funded operations are not established at this point.',
    });
  for (const m of plan.milestones)
    m.tasks?.forEach((t, i) => {
      const line = plan.lines.find((l) => l.id === t.fundingId && l.kind === 'funding');
      if (!line || !m.values[i] || t.status === 'Done') return;
      const j = line.values.findIndex((v) => v > 0);
      if (j >= 0 && j <= i)
        flags.push({
          id: 'timing-' + m.id + i,
          severity: 'warning',
          title: line.label + ' may arrive too early in the forecast',
          detail:
            m.values[i] +
            ' is due in ' +
            q(i) +
            '. Funding is planned in ' +
            q(j) +
            '. Allow time for diligence and closing.',
        });
    });
  return flags.sort((x, y) => ORDER[x.severity] - ORDER[y.severity]);
}

/** The cost line with the biggest jump above its own typical level (at least 2.5x, and a meaningful share of costs). */
export function findSpike(plan: Plan): { line: Plan['lines'][number]; q: number; ratio: number } | null {
  let best: { line: Plan['lines'][number]; q: number; ratio: number } | null = null;
  const quarterCosts = Array.from({ length: QUARTERS }, (_, i) =>
    plan.lines.filter((l) => l.kind === 'cost').reduce((s, l) => s + (l.values[i] || 0), 0),
  );
  for (const line of plan.lines.filter((l) => l.kind === 'cost')) {
    const sorted = [...line.values].sort((x, y) => x - y);
    const median = (sorted[3] + sorted[4]) / 2;
    if (median <= 0) continue;
    line.values.forEach((v, i) => {
      const ratio = v / median;
      if (ratio >= 2.5 && v >= 0.15 * quarterCosts[i] && (!best || ratio > best.ratio))
        best = { line, q: i, ratio };
    });
  }
  return best;
}
