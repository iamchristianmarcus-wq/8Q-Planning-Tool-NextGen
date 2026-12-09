import type { FundraisingSettings, Plan, Scenario } from './types';

export const NO_SCENARIO: Scenario = { revenueDelayQ: 0, revenueChangePct: 0, costChangePct: 0, fundingDelayQ: 0 };

/** Defaults: talks start 9 months before cash runs out; raise 18 months of runway plus 20%. */
export const DEFAULT_FUNDRAISING: FundraisingSettings = { leadMonths: 9, targetRunwayMonths: 18, bufferPct: 20, postRaiseBurn: null };

let counter = 0;
export const newId = () => `${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** The original "Company 8Q operating plan, June 2016" sheet, as an example plan. */
export function examplePlan(): Plan {
  return {
    version: 1,
    company: 'Example: hardware startup (8Q sheet, June 2016)',
    currency: 'USD',
    start: { year: 2015, quarter: 3 },
    // The sheet books the $2.5M convertible note as Q3 2015 income; here it is the cash in the bank at the start.
    openingCash: 2500000,
    lines: [
      { id: 'rev-sales', label: 'Sales', kind: 'revenue', values: [0, 0, 0, 0, 0, 0, 0, 360000] },
      { id: 'grant-1', label: 'Federal grant #1 (budgeted)', kind: 'grant', secured: true, values: [0, 125000, 0, 150000, 0, 350000, 700000, 0] },
      { id: 'fund-a', label: 'Series A', kind: 'funding', secured: false, values: [0, 0, 0, 0, 6500000, 0, 0, 0] },
      { id: 'cost-people', label: 'People', kind: 'cost', values: [110000, 125000, 170000, 180000, 225000, 350000, 375000, 400000] },
      { id: 'cost-rent', label: 'Rent', kind: 'cost', values: [0, 15000, 22500, 27000, 27000, 27000, 75000, 75000] },
      { id: 'cost-materials', label: 'Materials, supplies, toll mfg', kind: 'cost', values: [0, 30000, 60000, 80000, 80000, 80000, 195000, 350000] },
      { id: 'cost-equipment', label: 'Equipment', kind: 'cost', values: [25000, 270000, 30000, 240000, 1000000, 800000, 100000, 50000] },
      { id: 'cost-other', label: 'Other', kind: 'cost', values: [40000, 30000, 30000, 30000, 90000, 30000, 30000, 40000] },
    ],
    milestones: [
      { id: 'm-hires', label: 'Key hires', values: ['', 'Applications Engineer', 'Applications Engineer, Technician', 'Technician', '2 Techs', 'VP Operations, VP Business Development', 'Design Engineer', 'Process Engineer (team ~10)'] },
      { id: 'm-plant', label: 'Plant / capacity', values: ['Build & debug process tools', '', '', 'Integrate process tools', '', '', 'Ramp pilot line', ''] },
      { id: 'm-led', label: 'Customers: LED', values: ['Sample & test', '', '', 'Product qualification', '', '', 'Product ramp', ''] },
      { id: 'm-battery', label: 'Customers: Battery', values: ['Design', '', '', 'Sample & test', '', 'Product qualification', '', ''] },
      { id: 'm-solar', label: 'Customers: Solar', values: ['Sample & test', '', '', '', 'Product qualification', '', '', ''] },
    ],
    assumptions: [
      '1. $2.5M convertible note in 3Q2015; $6-7M Series A equity in 3Q2016.',
      '2. 60-day working capital lag between inventory and sales; aim to have inventory pre-paid by customers or bank-financed.',
      '3. Expected 2018 contribution margin up to 60%, depending on product mix.',
      '4. Capex efficiency of $5 revenue per $1 capex in 2018 (factory 1), rising to $7:$1 in 2019-20 (factory 2).',
      '5. Non-COGS opex below 30% of sales in 2018.',
      '6. Series B 2Q-3Q17: $10M equity, $5-8M debt.',
      '7. Operating breakeven in 2018 at $15M/yr revenue.',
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
