/** Number of quarters in an 8Q operating plan. */
export const QUARTERS = 8;

export type Currency = 'DKK' | 'EUR' | 'USD' | 'SEK' | 'NOK' | 'GBP';
export const CURRENCIES: Currency[] = ['DKK', 'EUR', 'USD', 'SEK', 'NOK', 'GBP'];

/**
 * revenue: money from customers.
 * grant:   non-dilutive money (grants, subsidies, prizes).
 * funding: equity or debt (investments, loans).
 * cost:    every cash outflow (people, rent, materials, equipment, other).
 */
export type LineKind = 'revenue' | 'grant' | 'funding' | 'cost';

export interface PlanLine {
  id: string;
  label: string;
  kind: LineKind;
  /** One amount per quarter, in the plan currency. */
  values: number[];
  /** Grants and funding only: is the money committed (signed / in the bank)? */
  secured?: boolean;
}

export interface Milestone {
  id: string;
  label: string;
  values: string[];
}

/** Scenario dials applied on top of the base plan. The base data is never copied. */
export interface Scenario {
  /** Shift all revenue N quarters later (0–4). */
  revenueDelayQ: number;
  /** Change revenue by this percentage (-100 to +100). */
  revenueChangePct: number;
  /** Change all costs by this percentage (-50 to +100). */
  costChangePct: number;
  /** Shift unsecured grants and funding N quarters later (0–4). */
  fundingDelayQ: number;
}

export interface Plan {
  version: 1;
  company: string;
  currency: Currency;
  /** First quarter of the plan. quarter is 1–4. */
  start: { year: number; quarter: number };
  /** Cash in the bank at the start of the first quarter. */
  openingCash: number;
  lines: PlanLine[];
  milestones: Milestone[];
  assumptions: string;
  scenario: Scenario;
}

export interface QuarterResult {
  revenue: number;
  grants: number;
  funding: number;
  costs: number;
  /** revenue + grants - costs. Excludes funding, as in the original 8Q sheet. */
  operatingResult: number;
  /** operatingResult + funding. */
  netCashFlow: number;
  startCash: number;
  endCash: number;
  /** Monthly operating burn in this quarter (0 if operating result is positive). */
  monthlyBurn: number;
  /** endCash / monthlyBurn. Infinity when not burning. */
  monthsOfCash: number;
}

export interface PlanResult {
  quarters: QuarterResult[];
  /** Months from plan start until cash goes below zero, or null if it never does. */
  cashOutMonth: number | null;
  /** Lowest end-of-quarter cash position (opening balance excluded). */
  lowestCash: number;
  /** Extra money needed to keep end-of-quarter cash at or above zero. */
  fundingGap: number;
  totalRevenue: number;
  totalCosts: number;
}
