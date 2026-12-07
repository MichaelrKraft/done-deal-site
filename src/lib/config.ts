/** Public URL of this marketing site (the production origin allowed by /api/remy-chat). */
export const SITE_URL = 'https://done-deal.co';

/** Done Deal web app, where every login and signup link on this site points. */
export const APP_URL = 'https://app.done-deal.info';
export const APP_LOGIN_URL = `${APP_URL}/login`;
export const APP_SIGNUP_URL = `${APP_URL}/signup`;

/** Plan prices in US dollars. The single source for every price shown on the site. */
export const PRICING = {
  perTransaction: 197,
  annualStandard: 997,
  // Owner-unconfirmed: what deal 11+ costs on the Annual Standard plan.
  annualStandardDealLimit: 10,
  annualUnlimited: 2500,
} as const;

/** Formats a whole-dollar amount the way the site shows prices, e.g. 2500 -> "$2,500". */
export function formatUsd(amount: number): string {
  return `$${amount.toLocaleString('en-US')}`;
}
