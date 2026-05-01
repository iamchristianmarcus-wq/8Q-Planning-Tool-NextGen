
export type CurrencyCode = 'USD' | 'EUR' | 'DKK' | 'NOK' | 'SEK';

export type RowCategory = 'income' | 'expense' | 'milestone';

export type Scenario = 'base' | 'stress';

export interface RowData {
  id: string;
  label: string;
  category: RowCategory;
  values: (number | string)[]; // Base Case values
  stressValues?: (number | string)[]; // Stress Test values
}

export enum ProjectPhase {
  MVP = 'MVP',
  ALPHA = 'Alpha',
  BETA = 'Beta',
  SCALE = 'Scale'
}

export interface FinancialTotals {
  quarterlyIncome: number;
  quarterlyExpense: number;
  quarterlyBalance: number;
  cumulativeBalance: number;
  runwayMonths: number;
  riskColor: 'green' | 'yellow' | 'red';
}

// Added QuarterData interface to support structured financial analysis by Gemini
export interface QuarterData {
  id: number;
  label: string;
  phase: ProjectPhase;
  income: Record<string, number | string>;
  expenses: Record<string, number | string>;
  milestones: Record<string, number | string>;
}
