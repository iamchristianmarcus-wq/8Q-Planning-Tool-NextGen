import { describe, expect, it } from 'vitest';
import { excel2016Plan as examplePlan } from './testPlans';
import { LIMITS, sanitizePlan } from './sanitize';

describe('sanitizePlan', () => {
  it('keeps a valid plan unchanged', () => {
    const p = examplePlan();
    expect(sanitizePlan(JSON.parse(JSON.stringify(p)))).toEqual(p);
  });

  it('rejects things that are not plans', () => {
    expect(sanitizePlan(null)).toBeNull();
    expect(sanitizePlan('plan')).toBeNull();
    expect(sanitizePlan({ company: 'x' })).toBeNull();
  });

  it('repairs bad values and enforces limits', () => {
    const p = sanitizePlan({
      currency: 'XXX',
      start: { year: 'abc', quarter: 9 },
      lines: [
        { kind: 'cost', label: 'x'.repeat(500), values: ['10', 'NaN', null, 1e20] },
        { kind: 'hack', values: [] },
        ...Array(100).fill({ kind: 'revenue', values: [] }),
      ],
      scenario: { revenueDelayQ: 99, costChangePct: -500 },
    })!;
    expect(p.currency).toBe('DKK');
    expect(p.start.quarter).toBe(4);
    expect(p.lines).toHaveLength(LIMITS.lines);
    expect(p.lines[0].label).toHaveLength(LIMITS.label);
    expect(p.lines[0].values).toEqual([10, 0, 0, LIMITS.amount, 0, 0, 0, 0]);
    expect(p.scenario.revenueDelayQ).toBe(4);
    expect(p.scenario.costChangePct).toBe(-50);
  });
});

describe('fundraising settings', () => {
  it('get defaults when an older saved plan has none', () => {
    const old = JSON.parse(JSON.stringify(examplePlan()));
    delete old.fundraising;
    expect(sanitizePlan(old)!.fundraising).toEqual({ leadMonths: 9, targetRunwayMonths: 18, bufferPct: 20, postRaiseBurn: null });
  });

  it('are clamped', () => {
    const p = JSON.parse(JSON.stringify(examplePlan()));
    p.fundraising = { leadMonths: 99, targetRunwayMonths: 1, bufferPct: -5, postRaiseBurn: -10 };
    expect(sanitizePlan(p)!.fundraising).toEqual({ leadMonths: 24, targetRunwayMonths: 6, bufferPct: 0, postRaiseBurn: 0 });
  });
});
