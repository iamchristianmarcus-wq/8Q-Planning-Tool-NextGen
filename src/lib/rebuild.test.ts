import { it, expect } from 'vitest';
import { analyze, computePlan } from './engine';
import { blankPlan } from './sample';
import { buildFlags } from './flags';
import { sanitizePlan } from './sanitize';
import { closeQuarter, empty } from './close';
import { workbook } from './xlsx';
import JSZip from 'jszip';
const blank = () => blankPlan({ year: 2026, quarter: 4 });
it('counts signed revenue only and retains repayments', () => {
  const p = blank();
  p.lines[0].values[0] = 300;
  p.lines[2].values[0] = -90;
  expect(analyze(p).securedBase.quarters[0].endCash).toBe(-90);
  p.lines[0].secured = true;
  expect(analyze(p).securedBase.quarters[0].endCash).toBe(210);
  expect(analyze(p).base.fundingGap).toBe(90);
});
it('detects an interim gap despite positive quarter end', () => {
  const p = blank();
  p.openingCash = 50;
  p.lines[3].values[0] = 300;
  p.lines[1].values[0] = 500;
  p.lines[1].receiptMonth = 3;
  const r = computePlan(50, p.lines);
  expect([r.fundingGap, r.cashOutMonth, r.quarters[0].endCash]).toEqual([150, 0.5, 250]);
});
it('never calls one grant-supported quarter sustainable', () => {
  const p = blank();
  p.lines[3].values.fill(200);
  p.lines[0].values[1] = 100;
  p.lines[1].values[1] = 100;
  const flags = buildFlags(p, analyze(p)).map((f) => f.id);
  expect(flags).toContain('temporary');
  expect(flags).not.toContain('breakeven');
});
it('retains actuals, tasks and evidence across year-end and import', () => {
  const p = blank();
  p.openingCash = 100;
  p.lines[0].values[1] = 800;
  p.milestones[0].values[0] = 'Pilot';
  p.milestones[0].tasks = [
    { ...empty(), status: 'Done', owner: 'Alice' },
    { ...empty(), owner: 'Bob' },
  ];
  p.risks = [{ claim: 'Price', evidence: 'Invoice', confidence: 'High' }];
  expect(() => closeQuarter(p, {}, '')).toThrow();
  const next = closeQuarter(
    p,
    Object.fromEntries(p.lines.map((l) => [l.id, l.kind === 'cost' ? '10' : '0'])),
    'Retest',
  );
  expect(next.start).toEqual({ year: 2027, quarter: 1 });
  expect(next.openingCash).toBe(50);
  expect(next.lines[0].values).toEqual([800, 0, 0, 0, 0, 0, 0, 0]);
  expect(next.milestones[0].tasks?.[0].owner).toBe('Bob');
  expect(next.reviews?.[0].outcomes[0]).toContain('Alice');
  expect(sanitizePlan(JSON.parse(JSON.stringify(next)))).toEqual(next);
});
it('warns when funding depends on a later milestone', () => {
  const p = blank();
  p.lines[2].values[0] = 50;
  p.milestones[0].values[1] = 'Pilot';
  p.milestones[0].tasks = [empty(), { ...empty(), fundingId: p.lines[2].id }];
  expect(buildFlags(p, analyze(p)).some((f) => f.id.startsWith('timing-'))).toBe(true);
});
it('writes financial cells as numbers and labels as text', async () => {
  const p = blank();
  p.company = 'A & B';
  p.lines[0].label = '=1+1';
  p.lines[0].values[0] = 450;
  const z = await JSZip.loadAsync(await (await workbook(p, analyze(p))).arrayBuffer());
  const sheet = await z.file('xl/worksheets/sheet1.xml')!.async('string');
  expect(sheet).toContain('A &amp; B');
  expect(sheet).toContain('<t>=1+1 (not secured)</t>');
  expect(sheet).toContain('<v>450</v>');
});
