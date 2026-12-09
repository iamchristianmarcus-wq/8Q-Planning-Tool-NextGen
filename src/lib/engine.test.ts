import { describe, expect, it } from 'vitest';
import { analyze, applyScenario, computePlan, fundraisingPlan, securedOnly, simpleRunway } from './engine';
import { NO_SCENARIO } from './sample';
import { excel2016Plan as examplePlan } from './testPlans';
import type { Plan, PlanLine } from './types';

/**
 * Values from "Company 8Q operating plan - June2016.xlsx", Sheet1.
 * Row 18 = Operating Income/Loss (= grant #1 + sales - total opex).
 * Row 19 = Cumulative, from the formula chain. Note: the sheet's G19 is a hardcoded
 * plug (=-(E5-1541000) = -959,000) that breaks the chain; the correct chained value is -832,500.
 */
const EXCEL_OPERATING = [-175000, -345000, -312500, -407000, -1422000, -937000, -75000, -555000];
const EXCEL_CUMULATIVE = [-175000, -520000, -832500, -1239500, -2661500, -3598500, -3673500, -4228500];

const excelLines = (): PlanLine[] => examplePlan().lines.filter((l) => l.id !== 'fund-a');

describe('computePlan against the original Excel sheet', () => {
  it('matches the operating result per quarter (row 18)', () => {
    const r = computePlan(0, excelLines());
    expect(r.quarters.map((q) => q.operatingResult)).toEqual(EXCEL_OPERATING);
  });

  it('matches the cumulative chain (row 19) when there is no funding', () => {
    const r = computePlan(0, excelLines());
    expect(r.quarters.map((q) => q.endCash)).toEqual(EXCEL_CUMULATIVE);
  });

  it('adds funding to cash but not to the operating result', () => {
    const p = examplePlan();
    expect(p.openingCash).toBe(2500000); // the sheet's convertible note, already in the bank
    const r = computePlan(p.openingCash, p.lines);
    expect(r.quarters[0].operatingResult).toBe(-175000);
    expect(r.quarters[0].endCash).toBe(2500000 - 175000);
    expect(r.quarters[4].endCash).toBe(2500000 + 6500000 - 2661500);
  });
});

describe('cash-out month and runway', () => {
  const plan = (opening: number, lines: PlanLine[]) => computePlan(opening, lines);
  const cost = (v: number[]): PlanLine => ({ id: 'c', label: 'Costs', kind: 'cost', values: v });

  it('is null when cash never goes below zero', () => {
    expect(plan(1000, [cost([0, 0, 0, 0, 0, 0, 0, 0])]).cashOutMonth).toBeNull();
  });

  it('interpolates inside the quarter: 300k cash, 300k per quarter burn = 3 months exactly survives', () => {
    expect(plan(300000, [cost([300000, 0, 0, 0, 0, 0, 0, 0])]).cashOutMonth).toBeNull();
  });

  it('finds the month cash crosses zero', () => {
    // 450k cash, 300k/quarter burn: Q1 ends with 150k, which lasts 1.5 months into Q2.
    const r = plan(450000, [cost(Array(8).fill(300000))]);
    expect(r.cashOutMonth).toBeCloseTo(4.5);
    expect(r.fundingGap).toBe(300000 * 8 - 450000);
  });

  it('lets funding at the start of a quarter rescue it', () => {
    const lines: PlanLine[] = [
      cost(Array(8).fill(300000)),
      { id: 'f', label: 'Round', kind: 'funding', secured: true, values: [0, 0, 5000000, 0, 0, 0, 0, 0] },
    ];
    // 700k lasts 7 months; funding arrives at month 6.
    expect(plan(700000, lines).cashOutMonth).toBeNull();
  });

  it('reports months of cash per quarter at that quarter burn', () => {
    const r = plan(1200000, [cost(Array(8).fill(300000))]);
    expect(r.quarters[0].monthlyBurn).toBe(100000);
    expect(r.quarters[0].monthsOfCash).toBe(9);
  });

  it('treats a negative opening balance as already out of cash', () => {
    expect(plan(-1, []).cashOutMonth).toBe(0);
  });
});

describe('example plan (Excel + Series A in Q5)', () => {
  it('survives with the Series A and runs out without it', () => {
    const a = analyze(examplePlan());
    expect(a.base.cashOutMonth).toBeNull();
    // End of Q4: 2.5M - 1,239,500 = 1,260,500. Q5 burn 474,000/month -> 2.66 months into Q5.
    expect(a.securedBase.cashOutMonth).toBeCloseTo(12 + 1260500 / 474000, 5);
  });
});

describe('scenario dials', () => {
  const base: Plan = { ...examplePlan(), scenario: { ...NO_SCENARIO } };

  it('change nothing at zero', () => {
    expect(applyScenario(base)).toEqual(base.lines);
  });

  it('delay revenue and scale it', () => {
    const lines = applyScenario({ ...base, scenario: { ...NO_SCENARIO, revenueDelayQ: 1, revenueChangePct: -50 } });
    const sales = lines.find((l) => l.kind === 'revenue')!;
    expect(sales.values).toEqual([0, 0, 0, 0, 0, 0, 0, 0]); // Q8 revenue pushed beyond the horizon
    const lines2 = applyScenario({ ...base, scenario: { ...NO_SCENARIO, revenueChangePct: -50 } });
    expect(lines2.find((l) => l.kind === 'revenue')!.values[7]).toBe(180000);
  });

  it('scale costs', () => {
    const lines = applyScenario({ ...base, scenario: { ...NO_SCENARIO, costChangePct: 10 } });
    expect(lines.find((l) => l.id === 'cost-people')!.values[0]).toBeCloseTo(121000);
  });

  it('delay only unsecured money', () => {
    const lines = applyScenario({ ...base, scenario: { ...NO_SCENARIO, fundingDelayQ: 2 } });
    expect(lines.find((l) => l.id === 'fund-a')!.values[6]).toBe(6500000);
    expect(lines.find((l) => l.id === 'grant-1')!.values[1]).toBe(125000); // secured: not delayed
  });

  it('do not modify the base plan', () => {
    const before = JSON.stringify(base.lines);
    applyScenario({ ...base, scenario: { revenueDelayQ: 2, revenueChangePct: -30, costChangePct: 20, fundingDelayQ: 2 } });
    expect(JSON.stringify(base.lines)).toBe(before);
  });

  it('securedOnly drops unsecured grants and funding only', () => {
    expect(securedOnly(base.lines).map((l) => l.id)).not.toContain('fund-a');
    expect(securedOnly(base.lines)).toHaveLength(base.lines.length - 1);
  });
});

describe('lowest cash and funding gap', () => {
  it('ignore the opening balance for lowest cash but count a negative one in the gap', () => {
    const r = computePlan(-100, [{ id: 'g', label: 'Grant', kind: 'grant', secured: true, values: [1000, 0, 0, 0, 0, 0, 0, 0] }]);
    expect(r.lowestCash).toBe(900);
    expect(r.fundingGap).toBe(100);
    expect(computePlan(0, [{ id: 'g', label: 'Grant', kind: 'grant', secured: true, values: [1000, 0, 0, 0, 0, 0, 0, 0] }]).lowestCash).toBe(1000);
  });
});

/** Revenue line with the same monthly amount every month. */
const rev = (m: number): PlanLine => ({ id: 'r', label: 'Revenue', kind: 'revenue', values: Array(8).fill(m * 3) });

/** Worked examples from the founder guide (monthly figures x 3 = quarterly). */
describe('guide examples', () => {

  it('Calc 1: 3M cash, 400k gross burn, 100k revenue -> net burn 300k, runway 10 months', () => {
    const r = computePlan(3000000, [rev(100000), { id: 'c', label: 'Costs', kind: 'cost', values: Array(8).fill(1200000) }]);
    expect(r.quarters[0].grossBurn).toBe(400000);
    expect(r.quarters[0].netBurn).toBe(300000);
    expect(simpleRunway(3000000, r.quarters[0])).toBe(10);
    expect(r.cashOutMonth).toBeCloseTo(10);
  });

  it('Calc 2: two hires from month 4 (+120k/month) cut runway from 10 to 8 months', () => {
    const r = computePlan(3000000, [rev(100000), { id: 'c', label: 'Costs', kind: 'cost', values: [1200000, ...Array(7).fill(1560000)] }]);
    expect(r.quarters[1].netBurn).toBe(420000);
    expect(r.cashOutMonth).toBeCloseTo(8);
    expect(simpleRunway(3000000, r.quarters[0])).toBe(10);
  });

  it('Calc 4: 500k net burn x 20 months + 20% buffer = 12M', () => {
    const p = examplePlan();
    p.fundraising = { leadMonths: 9, targetRunwayMonths: 20, bufferPct: 20, postRaiseBurn: 500000 };
    const a = analyze(p);
    const f = fundraisingPlan(p, a.base, a.securedBase);
    expect(f.base).toBe(10000000);
    expect(f.buffer).toBe(2000000);
    expect(f.raiseTarget).toBe(12000000);
    expect(f.burnFromPlan).toBe(false);
  });
});

describe('net burn', () => {
  it('is negative when revenue and grants exceed costs, and then simple runway is null', () => {
    const r = computePlan(100, [rev(500), { id: 'c', label: 'Costs', kind: 'cost', values: Array(8).fill(300) }]);
    expect(r.quarters[0].netBurn).toBe(-400);
    expect(r.quarters[0].monthlyBurn).toBe(0);
    expect(simpleRunway(100, r.quarters[0])).toBeNull();
  });

  it('counts grant payouts as cash in, but not funding', () => {
    const r = computePlan(0, [
      { id: 'g', label: 'Grant', kind: 'grant', secured: true, values: [300, 0, 0, 0, 0, 0, 0, 0] },
      { id: 'f', label: 'Round', kind: 'funding', secured: true, values: [3000, 0, 0, 0, 0, 0, 0, 0] },
      { id: 'c', label: 'Costs', kind: 'cost', values: Array(8).fill(900) },
    ]);
    expect(r.quarters[0].netBurn).toBe(200);
    expect(r.quarters[1].netBurn).toBe(300);
  });
});

describe('fundraising plan from the example', () => {
  it('uses the average net burn of the last four quarters and starts talks lead-time months before secured cash runs out', () => {
    const a = analyze(examplePlan());
    // Last four quarters operating results: -1,422,000, -937,000, -75,000, -555,000 -> 2,989,000 / 12 months
    expect(a.fundraising.postRaiseBurn).toBeCloseTo(2989000 / 12);
    expect(a.fundraising.raiseTarget).toBeCloseTo((2989000 / 12) * 18 * 1.2);
    expect(a.fundraising.startTalksMonth).toBeCloseTo(a.securedBase.cashOutMonth! - 9);
  });
});
