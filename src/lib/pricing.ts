// Single source of truth for Done Deal pricing shown on the marketing site.
// Display only: billing itself lives in the app (app.done-deal.info), not here.

export const PER_TRANSACTION = 197;
export const ANNUAL_STANDARD = 997;
export const ANNUAL_STANDARD_LIMIT = 10;
export const ANNUAL_UNLIMITED = 2500;
export const HUMAN_TC = 400;
export const TRIAL_DAYS = 14;

/** Annual Standard cost per deal at its 10-deal limit, as the site advertises it ($997 / 10, rounded down to $99). */
export const ANNUAL_STANDARD_PER_DEAL = Math.floor(ANNUAL_STANDARD / ANNUAL_STANDARD_LIMIT);

/** Features every plan gets (plans differ only by transaction volume). */
export const PLAN_FEATURES = [
  'AI Transaction Coordination',
  'Automated Deadline Tracking & Alerts',
  'Email Drafting & Follow-Up Automation',
  'Real-Time Compliance Monitoring',
  'Multi-Transaction Dashboard',
  'Vendor Scheduling & Calendar Sync',
  'Document Management & Scanning',
];

export const PLAN_INCLUDES = [
  'Live Onboarding',
  `${TRIAL_DAYS}-Day Free Trial`,
  'Cancel Anytime',
  '24/7 Support',
];

export const SIGNUP_URL ='https://app.done-deal.info/signup';

export type PlanId = 'pay-per-transaction' | 'annual-standard' | 'annual-unlimited';

export const PLAN_NAMES: Record<PlanId, string> = {
  'pay-per-transaction': 'Pay-Per-Transaction',
  'annual-standard': 'Annual Standard',
  'annual-unlimited': 'Annual Unlimited',
};

export interface BestPlan {
  id: PlanId;
  name: string;
  annual: number;
}

/**
 * Cheapest plan for a yearly deal count. Ties go to Pay-Per-Transaction, then Annual Standard.
 * Break-evens: 1-5 Pay-Per-Transaction, 6-10 Annual Standard, 11-12 Pay-Per-Transaction, 13+ Annual Unlimited.
 */
export function getBestPlan(deals: number): BestPlan {
  const paygo = deals * PER_TRANSACTION;
  const standard = deals <= ANNUAL_STANDARD_LIMIT ? ANNUAL_STANDARD : Infinity;
  const unlimited = ANNUAL_UNLIMITED;

  let id: PlanId = 'annual-unlimited';
  let annual = unlimited;
  if (paygo <= standard && paygo <= unlimited) {
    id = 'pay-per-transaction';
    annual = paygo;
  } else if (standard <= unlimited) {
    id = 'annual-standard';
    annual = standard;
  }
  return { id, name: PLAN_NAMES[id], annual };
}

/** Signup link carrying the chosen plan as `?plan=` (the app may ignore it; UNVERIFIED that it reads it). */
export function signupUrl(plan: PlanId): string {
  return `${SIGNUP_URL}?plan=${plan}`;
}

/** Formats whole dollars as "$2,500" with a fixed locale so server and client render the same string. */
export function formatUsd(amount: number): string {
  return `$${amount.toLocaleString('en-US')}`;
}
