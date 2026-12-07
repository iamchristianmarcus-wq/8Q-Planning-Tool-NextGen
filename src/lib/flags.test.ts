import { describe, expect, it } from 'vitest';
import { analyze } from './engine';
import { buildFlags } from './flags';
import { examplePlan } from './sample';
import type { Plan } from './types';

const ids = (p: Plan) => buildFlags(p, analyze(p)).map((f) => f.id);

describe('buildFlags', () => {
  it('flags the example plan as depending on the unsecured Series A', () => {
    const flags = buildFlags(examplePlan(), analyze(examplePlan()));
    const dep = flags.find((f) => f.id === 'depends-on-unsecured')!;
    expect(dep).toBeDefined();
    expect(dep.detail).toContain('Series A');
    expect(dep.detail).toContain('Sep 2016');
    expect(dep.detail).toContain('Mar 2016');
    expect(ids(examplePlan())).toContain('spike');
  });

  it('flags cash-out as critical and sorts it first', () => {
    const p = examplePlan();
    p.lines = p.lines.filter((l) => l.id !== 'fund-a');
    const flags = buildFlags(p, analyze(p));
    expect(flags[0].id).toBe('cash-out');
    expect(flags[0].severity).toBe('critical');
    expect(flags.map((f) => f.id)).not.toContain('depends-on-unsecured');
  });

  it('says "start now" when cash runs out within six months', () => {
    const p = examplePlan();
    p.lines = p.lines.filter((l) => l.kind === 'cost');
    p.openingCash = 200000;
    const f = buildFlags(p, analyze(p)).find((x) => x.id === 'cash-out')!;
    expect(f.detail).toContain('start now');
  });

  it('reports whether the stress scenario breaks the plan', () => {
    const p = examplePlan();
    p.scenario.fundingDelayQ = 2;
    expect(ids(p)).toContain('scenario-breaks');
    p.scenario = { revenueDelayQ: 0, revenueChangePct: 0, costChangePct: -1, fundingDelayQ: 0 };
    expect(ids(p)).toContain('scenario-survives');
  });

  it('flags a plan without revenue', () => {
    const p = examplePlan();
    p.lines = p.lines.filter((l) => l.kind !== 'revenue');
    expect(ids(p)).toContain('no-revenue');
  });

  it('finds operating breakeven', () => {
    const p = examplePlan();
    p.lines.find((l) => l.kind === 'revenue')!.values = [0, 0, 0, 0, 0, 2000000, 2000000, 2000000];
    const f = buildFlags(p, analyze(p)).find((x) => x.id === 'breakeven')!;
    expect(f.title).toContain('Q4 2016');
  });
});
