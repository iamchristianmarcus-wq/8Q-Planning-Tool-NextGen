import { DEFAULT_FUNDRAISING, NO_SCENARIO } from './sample';
import type { Plan } from './types';

/**
 * Test fixture: the original "Company 8Q operating plan, June 2016" sheet (USD).
 * The $2.5M convertible note is the opening cash; Series A of $6.5M in Q3 2016, not secured.
 * Used to check the calculations against the spreadsheet. Not shown in the app.
 */
export function excel2016Plan(): Plan {
  return {
    version: 1,
    company: 'Company 8Q operating plan, June 2016',
    currency: 'USD',
    start: { year: 2015, quarter: 3 },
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
    ],
    assumptions: '1. $2.5M convertible note in 3Q2015; $6-7M Series A equity in 3Q2016.',
    scenario: { ...NO_SCENARIO },
    fundraising: { ...DEFAULT_FUNDRAISING },
  };
}
