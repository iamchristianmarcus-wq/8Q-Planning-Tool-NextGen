import { describe, expect, it } from 'vitest';
import { analyze, runwayEstimate } from './engine';
import { buildFlags } from './flags';
import { quarterLabel } from './quarters';
import { examplePlan } from './sample';

const start = { year: 2026, quarter: 4 };

describe('example plan (fictional DKK startup)', () => {
  const plan = examplePlan(start);
  const a = analyze(plan);
  const flags = buildFlags(plan, a);
  const byId = (id: string) => flags.find((f) => f.id === id);

  it('starts in the given quarter, in DKK, and calls itself fictional', () => {
    expect(plan.currency).toBe('DKK');
    expect(quarterLabel(plan.start, 0)).toBe('Q4 2026');
    expect(plan.company).toMatch(/fictional/i);
    expect(plan.assumptions).toMatch(/fictional/i);
  });

  it('starts in the current quarter by default', () => {
    expect(examplePlan().start).toEqual({
      year: new Date().getFullYear(),
      quarter: Math.floor(new Date().getMonth() / 3) + 1,
    });
  });

  it('is funded through the plan with the seed round, but runs out in Q4 without unsigned sales and Q5 with signed sales', () => {
    expect(a.base.cashOutMonth).toBeNull();
    // End of quarter 4: 690,000. Quarter 5 net burn: 2,990,000 / 3 per month.
    expect(a.securedBase.cashOutMonth).toBeCloseTo(12 - 30000 / (1775000 / 3), 5);
    const signed = analyze({
      ...plan,
      lines: plan.lines.map((l) => (l.kind === 'revenue' ? { ...l, secured: true } : l)),
    });
    expect(signed.securedBase.cashOutMonth).toBeCloseTo(12 + 690000 / (2990000 / 3), 5);
    expect(byId('depends-on-unsecured')!.detail).toContain('Seed round');
  });

  it('flags the production batch and shows what it buys', () => {
    const spike = byId('spike')!;
    expect(spike.title).toBe('Product, materials & production jumps in Q4 2027');
    expect(spike.detail).toContain('First production batch: 200 units');
    expect(spike.detail).toContain('timing of all uncommitted inflows');
  });

  it('estimates runway beyond the 24-month forecast', () => {
    const r = runwayEstimate(a.base);
    expect(r.beyondHorizon).toBe(true);
    // 3,580,000 at the end, net burn 1,780,000 / 3 per month in the last quarter.
    expect(r.extraMonths).toBeCloseTo(3580000 / (1780000 / 3), 5);
    expect(r.months).toBeCloseTo(24 + r.extraMonths, 5);
  });

  it('gives every warning a next step', () => {
    for (const f of flags.filter((x) => x.severity !== 'good')) expect(f.action, f.id).toBeTruthy();
  });
});

describe('runwayEstimate', () => {
  it('returns the cash-out month when cash runs out inside the plan', () => {
    const a = analyze({ ...examplePlan(start), lines: examplePlan(start).lines.filter((l) => l.kind === 'cost') });
    const r = runwayEstimate(a.base);
    expect(r.beyondHorizon).toBe(false);
    expect(r.months).toBe(a.base.cashOutMonth);
  });

  it('returns null months when the plan ends cash positive', () => {
    const p = examplePlan(start);
    p.lines.find((l) => l.kind === 'revenue')!.values = Array(8).fill(10000000);
    expect(runwayEstimate(analyze(p).base)).toEqual({ months: null, beyondHorizon: true, extraMonths: 0 });
  });
});
