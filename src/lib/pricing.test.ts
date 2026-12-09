import { describe, expect, it } from 'vitest';
import {
  ANNUAL_STANDARD,
  ANNUAL_STANDARD_LIMIT,
  ANNUAL_STANDARD_PER_DEAL,
  ANNUAL_UNLIMITED,
  PER_TRANSACTION,
  PLAN_INCLUDES,
  PLAN_NAMES,
  SIGNUP_URL,
  formatUsd,
  getBestPlan,
  signupUrl,
} from '@/lib/pricing';

describe('pricing constants', () => {
  it('Task 5: list prices and derived values stay as advertised', () => {
    expect(PER_TRANSACTION).toBe(197);
    expect(ANNUAL_STANDARD).toBe(997);
    expect(ANNUAL_STANDARD_LIMIT).toBe(10);
    expect(ANNUAL_UNLIMITED).toBe(2500);
    expect(ANNUAL_STANDARD_PER_DEAL).toBe(99);
    expect(PLAN_INCLUDES).toContain('14-Day Free Trial');
  });
});

describe('getBestPlan', () => {
  const idFor = (deals: number) => getBestPlan(deals).id;
  const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

  it('Task 5: 1-5 deals -> pay-per-transaction at deals x $197', () => {
    for (const d of range(1, 5)) {
      expect(getBestPlan(d)).toEqual({ id: 'pay-per-transaction', name: 'Pay-Per-Transaction', annual: d * 197 });
    }
  });

  it('Task 5: 6-10 deals -> annual-standard at $997', () => {
    for (const d of range(6, 10)) {
      expect(getBestPlan(d)).toEqual({ id: 'annual-standard', name: 'Annual Standard', annual: 997 });
    }
  });

  it('Task 5: 11-12 deals -> pay-per-transaction at $2,167 and $2,364', () => {
    expect(getBestPlan(11)).toEqual({ id: 'pay-per-transaction', name: 'Pay-Per-Transaction', annual: 2167 });
    expect(getBestPlan(12)).toEqual({ id: 'pay-per-transaction', name: 'Pay-Per-Transaction', annual: 2364 });
  });

  it('Task 5: 13+ deals -> annual-unlimited at $2,500', () => {
    for (const d of [13, 20, 50, 500]) {
      expect(getBestPlan(d)).toEqual({ id: 'annual-unlimited', name: 'Annual Unlimited', annual: 2500 });
    }
  });

  it('Task 5: ties go to pay-per-transaction', () => {
    // Fractional deal counts where pay-per-transaction exactly equals the other plan's price.
    expect(getBestPlan(ANNUAL_STANDARD / PER_TRANSACTION)).toMatchObject({ id: 'pay-per-transaction', annual: 997 });
    expect(getBestPlan(ANNUAL_UNLIMITED / PER_TRANSACTION)).toMatchObject({ id: 'pay-per-transaction', annual: 2500 });
  });

  it('Task 5: 0 deals -> pay-per-transaction at $0', () => {
    expect(getBestPlan(0)).toEqual({ id: 'pay-per-transaction', name: 'Pay-Per-Transaction', annual: 0 });
  });

  it('Task 5: name always matches PLAN_NAMES', () => {
    for (const d of range(0, 30)) expect(getBestPlan(d).name).toBe(PLAN_NAMES[idFor(d)]);
  });
});

describe('signupUrl and formatUsd', () => {
  it('Task 5: signupUrl appends ?plan=<id>', () => {
    expect(signupUrl('annual-standard')).toBe(`${SIGNUP_URL}?plan=annual-standard`);
    expect(SIGNUP_URL).toBe('https://app.done-deal.info/signup');
  });

  it('Task 5: formatUsd formats whole dollars en-US', () => {
    expect(formatUsd(2500)).toBe('$2,500');
    expect(formatUsd(197)).toBe('$197');
    expect(formatUsd(0)).toBe('$0');
  });
});
