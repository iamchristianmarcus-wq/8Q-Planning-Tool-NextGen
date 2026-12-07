import { QUARTERS, type Plan, type PlanLine, type PlanResult, type QuarterResult } from './types';

/**
 * Timing convention (documented so the numbers can be checked by hand):
 * - Grants and funding land at the START of their quarter.
 * - Revenue and costs are spread evenly over the quarter's three months.
 * End-of-quarter cash does not depend on this; only the cash-out month does.
 */

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

function valueAt(line: PlanLine, q: number): number {
  const v = line.values[q];
  return typeof v === 'number' && Number.isFinite(v) ? v : 0;
}

function shift(values: number[], by: number): number[] {
  if (by <= 0) return values.slice(0, QUARTERS);
  return Array.from({ length: QUARTERS }, (_, i) => (i - by >= 0 ? values[i - by] ?? 0 : 0));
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
    // Lump sums arrive at the start of the quarter; operations run evenly over 3 months.
    const lumpSums = grants + funding;
    const monthlyOps = (revenue - costs) / 3;
    const afterLumps = startCash + lumpSums;
    if (cashOutMonth === null) {
      if (afterLumps < 0) {
        // Only possible with negative lump sums, e.g. a loan repayment entered as negative funding.
        cashOutMonth = q * 3;
      } else if (monthlyOps < 0 && afterLumps / -monthlyOps < 3) {
        cashOutMonth = q * 3 + afterLumps / -monthlyOps;
      }
    }

    cash = startCash + netCashFlow;
    const monthlyBurn = operatingResult < 0 ? -operatingResult / 3 : 0;

    quarters.push({
      revenue,
      grants,
      funding,
      costs,
      operatingResult,
      netCashFlow,
      startCash,
      endCash: cash,
      monthlyBurn,
      monthsOfCash: monthlyBurn > 0 ? Math.max(0, cash) / monthlyBurn : Infinity,
    });
  }

  const lowestCash = Math.min(...quarters.map((r) => r.endCash));
  return {
    quarters,
    cashOutMonth,
    lowestCash,
    fundingGap: Math.max(0, -Math.min(lowestCash, Number.isFinite(openingCash) ? openingCash : 0)),
    totalRevenue: sum(quarters.map((r) => r.revenue)),
    totalCosts: sum(quarters.map((r) => r.costs)),
  };
}

export interface Analysis {
  base: PlanResult;
  scenario: PlanResult;
  /** Base plan with only secured grants and funding. */
  securedBase: PlanResult;
  scenarioActive: boolean;
}

export function isScenarioActive(plan: Plan): boolean {
  const s = plan.scenario;
  return s.revenueDelayQ !== 0 || s.revenueChangePct !== 0 || s.costChangePct !== 0 || s.fundingDelayQ !== 0;
}

export function analyze(plan: Plan): Analysis {
  return {
    base: computePlan(plan.openingCash, plan.lines),
    scenario: computePlan(plan.openingCash, applyScenario(plan)),
    securedBase: computePlan(plan.openingCash, securedOnly(plan.lines)),
    scenarioActive: isScenarioActive(plan),
  };
}
