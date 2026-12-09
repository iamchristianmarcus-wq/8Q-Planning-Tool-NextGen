import { CURRENCIES, QUARTERS, type Currency, type LineKind, type Plan } from './types';

export const LIMITS = {
  lines: 40,
  milestones: 15,
  label: 80,
  milestoneText: 160,
  assumptions: 4000,
  company: 80,
  amount: 1e12,
};

const KINDS: LineKind[] = ['revenue', 'grant', 'funding', 'cost'];

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, max: number, fallback = '') => (typeof v === 'string' ? v.slice(0, max) : fallback);
const num = (v: unknown, fallback = 0) => {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN;
  return Number.isFinite(n) ? Math.max(-LIMITS.amount, Math.min(LIMITS.amount, n)) : fallback;
};
const clampInt = (v: unknown, min: number, max: number) => Math.round(Math.max(min, Math.min(max, num(v))));
const id = (v: unknown, i: number) => (typeof v === 'string' && /^[\w-]{1,40}$/.test(v) ? v : `item-${i}`);

/**
 * Turn untrusted input (localStorage, an imported file, a request body) into a valid Plan.
 * Returns null when the input is not recognisably a plan.
 */
export function sanitizePlan(input: unknown): Plan | null {
  if (!isObj(input) || !Array.isArray(input.lines)) return null;
  const start = isObj(input.start) ? input.start : {};
  const scenario = isObj(input.scenario) ? input.scenario : {};
  const fr = isObj(input.fundraising) ? input.fundraising : {};
  const currency = CURRENCIES.includes(input.currency as Currency) ? (input.currency as Currency) : 'DKK';

  const lines = input.lines
    .filter(isObj)
    .filter((l) => KINDS.includes(l.kind as LineKind))
    .slice(0, LIMITS.lines)
    .map((l, i) => {
      const kind = l.kind as LineKind;
      const values = Array.from({ length: QUARTERS }, (_, q) => num(Array.isArray(l.values) ? l.values[q] : 0));
      return {
        id: id(l.id, i),
        label: str(l.label, LIMITS.label, 'Untitled'),
        kind,
        values,
        ...(kind === 'grant' || kind === 'funding' ? { secured: l.secured === true } : {}),
      };
    });

  const milestones = (Array.isArray(input.milestones) ? input.milestones : [])
    .filter(isObj)
    .slice(0, LIMITS.milestones)
    .map((m, i) => ({
      id: id(m.id, 100 + i),
      label: str(m.label, LIMITS.label, 'Milestone'),
      values: Array.from({ length: QUARTERS }, (_, q) => str(Array.isArray(m.values) ? m.values[q] : '', LIMITS.milestoneText)),
    }));

  return {
    version: 1,
    company: str(input.company, LIMITS.company, 'My startup'),
    currency,
    start: { year: clampInt(start.year ?? new Date().getFullYear(), 1990, 2100), quarter: clampInt(start.quarter ?? 1, 1, 4) },
    openingCash: num(input.openingCash),
    lines,
    milestones,
    assumptions: str(input.assumptions, LIMITS.assumptions),
    scenario: {
      revenueDelayQ: clampInt(scenario.revenueDelayQ, 0, 4),
      revenueChangePct: clampInt(scenario.revenueChangePct, -100, 100),
      costChangePct: clampInt(scenario.costChangePct, -50, 100),
      fundingDelayQ: clampInt(scenario.fundingDelayQ, 0, 4),
    },
    // Plans saved before these settings existed get the defaults.
    fundraising: {
      leadMonths: clampInt(fr.leadMonths ?? 9, 1, 24),
      targetRunwayMonths: clampInt(fr.targetRunwayMonths ?? 18, 6, 36),
      bufferPct: clampInt(fr.bufferPct ?? 20, 0, 100),
      postRaiseBurn: fr.postRaiseBurn === null || fr.postRaiseBurn === undefined ? null : Math.max(0, num(fr.postRaiseBurn)),
    },
  };
}
