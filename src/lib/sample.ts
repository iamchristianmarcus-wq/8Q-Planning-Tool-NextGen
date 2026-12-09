import { currentQuarter } from './quarters';
import type { FundraisingSettings, Plan, Scenario } from './types';

export const NO_SCENARIO: Scenario = { revenueDelayQ: 0, revenueChangePct: 0, costChangePct: 0, fundingDelayQ: 0 };

/** Defaults: talks start 9 months before cash runs out; raise 18 months of runway plus 20%. */
export const DEFAULT_FUNDRAISING: FundraisingSettings = { leadMonths: 9, targetRunwayMonths: 18, bufferPct: 20, postRaiseBurn: null };

let counter = 0;
export const newId = () => `${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/**
 * The example plan shown on first visit: a fictional Danish hardware + software startup.
 * It starts in the current quarter and refers to quarters by number, so it stays coherent
 * whenever it is opened.
 */
export function examplePlan(start: Plan['start'] = currentQuarter()): Plan {
  return {
    version: 1,
    company: 'Example: fictional hardware startup (DKK)',
    currency: 'DKK',
    start,
    openingCash: 5000000,
    lines: [
      { id: 'rev-customers', label: 'Customer contracts', kind: 'revenue', values: [0, 120000, 240000, 360000, 600000, 900000, 1300000, 1800000] },
      { id: 'grant-innobooster', label: 'Innobooster grant', kind: 'grant', secured: true, values: [600000, 0, 600000, 0, 0, 0, 0, 0] },
      { id: 'fund-seed', label: 'Seed round', kind: 'funding', secured: false, values: [0, 0, 0, 0, 12000000, 0, 0, 0] },
      { id: 'cost-people', label: 'People (salaries incl. employer costs)', kind: 'cost', values: [900000, 1000000, 1100000, 1100000, 1800000, 2100000, 2300000, 2300000] },
      { id: 'cost-rent', label: 'Rent & office', kind: 'cost', values: [75000, 75000, 75000, 75000, 120000, 120000, 120000, 120000] },
      { id: 'cost-product', label: 'Product, materials & production', kind: 'cost', values: [200000, 250000, 250000, 300000, 1200000, 400000, 450000, 500000] },
      { id: 'cost-sales', label: 'Sales & marketing', kind: 'cost', values: [60000, 90000, 120000, 150000, 350000, 400000, 450000, 500000] },
      { id: 'cost-other', label: 'Software, legal & accounting', kind: 'cost', values: [100000, 80000, 80000, 150000, 120000, 100000, 100000, 160000] },
    ],
    milestones: [
      { id: 'm-product', label: 'Product', values: ['Prototype v2 field-tested', 'Pilot units at 3 customers', 'Design frozen for production', 'CE certification submitted', 'First production batch: 200 units', 'Production units shipping', 'Analytics software module', 'Cost-down version 2'] },
      { id: 'm-customers', label: 'Customers', values: ['3 pilots signed', 'First paid pilot', '3 paying customers', '5 paying customers', '8 paying customers', '10 paying customers', '13 paying customers', '17 paying customers'] },
      { id: 'm-hires', label: 'Key hires', values: ['', 'Hardware engineer', '', 'Head of sales search starts', '2 engineers, head of sales', 'Customer success lead', 'Production engineer', ''] },
      { id: 'm-funding', label: 'Funding', values: ['Innobooster tranche 1', 'Investor introductions begin', 'Innobooster tranche 2, seed pitching', 'Seed due diligence', 'Seed round closes', '', '', 'Prepare Series A story'] },
    ],
    assumptions: [
      '1. Fictional example company. All amounts in DKK, excluding VAT.',
      '2. Pre-seed of DKK 5M is closed and in the bank at the start of the plan.',
      '3. Innobooster grant of DKK 1.2M is approved and paid in two tranches (quarters 1 and 3).',
      '4. A DKK 12M seed round is planned to close in quarter 5. It is not secured, so investor talks must start early.',
      '5. Pilot customers convert to paid contracts from quarter 2; customers pay 30 days after invoice.',
      '6. An average paying customer is worth DKK 25-40k per month.',
      '7. The first production batch (DKK 1.2M) is paid upfront in quarter 5, after the seed round closes.',
      '8. After the seed: two engineers, a head of sales and a customer success lead. Salaries include employer costs.',
    ].join('\n'),
    scenario: { ...NO_SCENARIO },
    fundraising: { ...DEFAULT_FUNDRAISING },
  };
}

/** An empty plan starting in the given quarter. */
export function blankPlan(start: Plan['start']): Plan {
  const zeros = () => Array(8).fill(0);
  return {
    version: 1,
    company: 'My startup',
    currency: 'DKK',
    start,
    openingCash: 0,
    lines: [
      { id: newId(), label: 'Sales', kind: 'revenue', values: zeros() },
      { id: newId(), label: 'Grants', kind: 'grant', secured: false, values: zeros() },
      { id: newId(), label: 'Investment', kind: 'funding', secured: false, values: zeros() },
      { id: newId(), label: 'People (salaries incl. taxes)', kind: 'cost', values: zeros() },
      { id: newId(), label: 'Rent & office', kind: 'cost', values: zeros() },
      { id: newId(), label: 'Product & materials', kind: 'cost', values: zeros() },
      { id: newId(), label: 'Sales & marketing', kind: 'cost', values: zeros() },
      { id: newId(), label: 'Other', kind: 'cost', values: zeros() },
    ],
    milestones: [
      { id: newId(), label: 'Product', values: Array(8).fill('') },
      { id: newId(), label: 'Customers', values: Array(8).fill('') },
      { id: newId(), label: 'Key hires', values: Array(8).fill('') },
    ],
    assumptions: '',
    scenario: { ...NO_SCENARIO },
    fundraising: { ...DEFAULT_FUNDRAISING },
  };
}
