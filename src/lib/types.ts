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
  /** Customer receipts, grants and funding: is the money committed (signed / in the bank)? */
  secured?: boolean;
  receiptMonth?: number;
}

export interface Milestone {
  id: string;
  label: string;
  values: string[];
  tasks?: Task[];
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

/** Fundraising assumptions the founder can change. */
export interface FundraisingSettings {
  /** Months from first investor conversation to money in the bank. */
  leadMonths: number;
  /** Months of runway the next round should buy. */
  targetRunwayMonths: number;
  /** Safety buffer on top, in percent. */
  bufferPct: number;
  /** Monthly net burn after the round. null = use the plan's average. */
  postRaiseBurn: number | null;
}

export type Task = { owner: string; due: string; status: string; fundingId: string };
export type Review = {
  period: string;
  currency: string;
  opening: number;
  closing: number;
  notes: string;
  rows: { label: string; kind: string; planned: number; actual: number }[];
  outcomes: string[];
};
export interface Plan {
  reviews?: Review[];
  risks?: { claim: string; evidence: string; confidence: string }[];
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
  fundraising: FundraisingSettings;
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
  /** Gross burn: all costs per month. */
  grossBurn: number;
  /** Net burn: costs minus revenue and grant payouts, per month. Negative = cash positive. */
  netBurn: number;
  /** Net burn, floored at 0. */
  monthlyBurn: number;
  /** endCash / net burn. Infinity when not burning. */
  monthsOfCash: number;
}

export interface PlanResult {
  quarters: QuarterResult[];
  /** Months from plan start until cash goes below zero, or null if it never does. */
  cashOutMonth: number | null;
  /** Lowest end-of-quarter cash position (opening balance excluded). */
  lowestCash: number;
  /** Extra money needed to keep modeled cash at or above zero. */
  fundingGap: number;
  totalRevenue: number;
  totalCosts: number;
}
