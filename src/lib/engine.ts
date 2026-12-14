import { QUARTERS, type Plan, type PlanLine, type PlanResult, type QuarterResult } from './types';

/**
 * Timing convention (documented so the numbers can be checked by hand):
 * - Grants and funding land at the start of the selected month.
 * - Revenue and costs are spread evenly over the quarter's three months.
 * End-of-quarter cash does not depend on this; the funding gap and cash-out month can change.
 */

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

function valueAt(line: PlanLine, q: number): number {
  const v = line.values[q];
  return typeof v === 'number' && Number.isFinite(v) ? v : 0;
}

function shift(values: number[], by: number): number[] {
  if (by <= 0) return values.slice(0, QUARTERS);
  return Array.from({ length: QUARTERS }, (_, i) => (i - by >= 0 ? (values[i - by] ?? 0) : 0));
}

/** Return the plan's lines with the scenario dials applied. Base data is not modified. */
export function applyScenario(plan: Plan): PlanLine[] {
  const s = plan.scenario;
  return plan.lines.map((line) => {
    const values = Array.from({ length: QUARTERS }, (_, q) => valueAt(line, q));
    switch (line.kind) {
      case 'revenue':
        return { ...line, values: shift(values, s.revenueDelayQ).map((v) => v * (1 + s.revenueChangePct / 100)) };
      case 'cost':
        return { ...line, values: values.map((v) => v * (1 + s.costChangePct / 100)) };
      case 'grant':
      case 'funding':
        return line.secured ? { ...line, values } : { ...line, values: shift(values, s.fundingDelayQ) };
    }
  });
}

/** Lines with all unsecured grants and funding removed: "what if the money we hope for never comes?" */
export function securedOnly(lines: PlanLine[]): PlanLine[] {
  return lines.filter((l) => !((l.kind === 'grant' || l.kind === 'funding') && !l.secured));
}

export function computePlan(openingCash: number, lines: PlanLine[]): PlanResult {
  const quarters: QuarterResult[] = [];
  let cash = Number.isFinite(openingCash) ? openingCash : 0;
  let trough = cash;
  let cashOutMonth: number | null = cash < 0 ? 0 : null;

  for (let q = 0; q < QUARTERS; q++) {
    const total = (kind: PlanLine['kind']) => sum(lines.filter((l) => l.kind === kind).map((l) => valueAt(l, q)));
    const revenue = total('revenue');
    const grants = total('grant');
    const funding = total('funding');
    const costs = total('cost');
    const operatingResult = revenue + grants - costs;
    const netCashFlow = operatingResult + funding;

    const startCash = cash;
    const ops = (revenue - costs) / 3;
    for (let m = 1; m <= 3; m++) {
      cash += sum(
        lines
          .filter((l) => (l.kind === 'funding' || l.kind === 'grant') && (l.receiptMonth ?? 1) === m)
          .map((l) => valueAt(l, q)),
      );
      if (Math.abs(cash) < 1e-8) cash = 0;
      if (cashOutMonth === null) {
        if (cash < 0) cashOutMonth = q * 3 + m - 1;
        else if (cash + ops < -1e-8) cashOutMonth = q * 3 + m - 1 + cash / -ops;
      }
      trough = Math.min(trough, cash, cash + ops);
      cash += ops;
    }
    if (trough > -1e-8) trough = 0;
    cash = startCash + netCashFlow;
    // Net burn = gross burn (all costs) minus cash coming in from revenue and grants.
    const grossBurn = costs / 3;
    const netBurn = -operatingResult / 3;
    const monthlyBurn = Math.max(0, netBurn);

    quarters.push({
      revenue,
      grants,
      funding,
      costs,
      operatingResult,
      netCashFlow,
      startCash,
      endCash: cash,
      grossBurn,
      netBurn,
      monthlyBurn,
      monthsOfCash: monthlyBurn > 0 ? Math.max(0, cash) / monthlyBurn : Infinity,
    });
  }

  const lowestCash = Math.min(...quarters.map((r) => r.endCash));
  return {
    quarters,
    cashOutMonth,
    lowestCash,
    fundingGap: Math.max(0, -trough),
    totalRevenue: sum(quarters.map((r) => r.revenue)),
    totalCosts: sum(quarters.map((r) => r.costs)),
  };
}

export interface Analysis {
  base: PlanResult;
  scenario: PlanResult;
  /** Committed inflows only, preserving all outflows. */
  securedBase: PlanResult;
  scenarioActive: boolean;
  /** Runway the simple way: cash today / net burn in the first quarter. null = not burning. */
  simpleRunway: number | null;
  fundraising: FundraisingResult;
}

export interface FundraisingResult {
  /** Monthly net burn used for the raise. */
  postRaiseBurn: number;
  /** true when postRaiseBurn comes from the plan, false when the founder typed it. */
  burnFromPlan: boolean;
  /** postRaiseBurn x target runway. */
  base: number;
  buffer: number;
  /** base + buffer. 0 when the plan is not burning. */
  raiseTarget: number;
  /** Month (offset from plan start) by which investor talks should start, based on secured money only. null = no raise needed within the plan. */
  startTalksMonth: number | null;
  /** Month cash runs out on secured money only. */
  securedCashOutMonth: number | null;
}

/**
 * Burn after the raise, from the plan: the average monthly net burn over the last four quarters,
 * where the plan is closest to post-raise spending.
 */
export function planPostRaiseBurn(r: PlanResult): number {
  const lastFour = r.quarters.slice(-4);
  return Math.max(0, sum(lastFour.map((q) => q.netBurn)) / lastFour.length);
}

/** How much to raise and when to start talking to investors. */
export function fundraisingPlan(plan: Plan, base: PlanResult, securedBase: PlanResult): FundraisingResult {
  const f = plan.fundraising;
  const burnFromPlan = f.postRaiseBurn === null;
  const postRaiseBurn = burnFromPlan ? planPostRaiseBurn(base) : Math.max(0, f.postRaiseBurn ?? 0);
  const baseAmount = postRaiseBurn * f.targetRunwayMonths;
  const buffer = baseAmount * (f.bufferPct / 100);
  const securedCashOutMonth = securedBase.cashOutMonth;
  return {
    postRaiseBurn,
    burnFromPlan,
    base: baseAmount,
    buffer,
    raiseTarget: baseAmount + buffer,
    startTalksMonth: securedCashOutMonth === null ? null : securedCashOutMonth - f.leadMonths,
    securedCashOutMonth,
  };
}

/** Cash today divided by the first quarter's net burn: the number founders usually quote. */
export function simpleRunway(openingCash: number, first: QuarterResult): number | null {
  if (first.netBurn <= 0) return null;
  return Math.max(0, openingCash) / first.netBurn;
}

export function isScenarioActive(plan: Plan): boolean {
  const s = plan.scenario;
  return s.revenueDelayQ !== 0 || s.revenueChangePct !== 0 || s.costChangePct !== 0 || s.fundingDelayQ !== 0;
}

export function analyze(plan: Plan): Analysis {
  const base = computePlan(plan.openingCash, plan.lines);
  const securedBase = computePlan(
    plan.openingCash,
    plan.lines.map((l) =>
      l.kind === 'cost' || l.secured ? l : { ...l, values: l.values.map((v) => Math.min(v, 0)) },
    ),
  );
  return {
    base,
    scenario: computePlan(plan.openingCash, applyScenario(plan)),
    securedBase,
    scenarioActive: isScenarioActive(plan),
    simpleRunway: simpleRunway(plan.openingCash, base.quarters[0]),
    fundraising: fundraisingPlan(plan, base, securedBase),
  };
}

export interface RunwayEstimate {
  /** Months of runway; null when the plan is cash positive at the end. */
  months: number | null;
  /** true when cash lasts past the 8 quarters and the months are extrapolated. */
  beyondHorizon: boolean;
  /** Months added beyond the horizon at the last quarter's net burn. */
  extraMonths: number;
}

/**
 * Runway including an estimate beyond the forecast: if cash lasts the whole plan,
 * add the months the final cash balance covers at the last quarter's net burn.
 */
export function runwayEstimate(r: PlanResult): RunwayEstimate {
  if (r.cashOutMonth !== null) return { months: r.cashOutMonth, beyondHorizon: false, extraMonths: 0 };
  const last = r.quarters[QUARTERS - 1];
  if (last.netBurn <= 0) return { months: null, beyondHorizon: true, extraMonths: 0 };
  const extraMonths = Math.max(0, last.endCash) / last.netBurn;
  return { months: QUARTERS * 3 + extraMonths, beyondHorizon: true, extraMonths };
}
