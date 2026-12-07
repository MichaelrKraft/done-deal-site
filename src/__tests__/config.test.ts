import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { APP_LOGIN_URL, APP_SIGNUP_URL, APP_URL, PRICING, SITE_URL, formatUsd } from '@/lib/config';

const SRC_DIR = join(process.cwd(), 'src');
const CONFIG_FILE = join(SRC_DIR, 'lib', 'config.ts');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === '__tests__' ? [] : sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

describe('PRICING (guards against accidental pricing drift)', () => {
  it('has exactly the published plan prices', () => {
    expect(PRICING).toEqual({
      perTransaction: 197,
      annualStandard: 997,
      annualStandardDealLimit: 10,
      annualUnlimited: 2500,
    });
  });

  it('derives the "$99/deal" figure shown on the Pricing section as exactly 99', () => {
    const perDeal = Math.floor(PRICING.annualStandard / PRICING.annualStandardDealLimit);
    expect(perDeal).toBe(99);
    expect(formatUsd(perDeal)).toBe('$99');
  });

  it('is cheaper per deal to buy the annual plan than to pay per transaction', () => {
    expect(PRICING.annualStandard / PRICING.annualStandardDealLimit).toBeLessThan(PRICING.perTransaction);
  });

  it('has no dollar price literals anywhere else in src (prices live only in config.ts)', () => {
    const priceLiteral = /\$\s?(197|997|2,?500|99)\b(?!\.\d)/;
    const offenders = sourceFiles(SRC_DIR)
      .filter((file) => file !== CONFIG_FILE)
      .filter((file) => priceLiteral.test(readFileSync(file, 'utf8')))
      .map((file) => relative(SRC_DIR, file));
    expect(offenders).toEqual([]);
  });
});

describe('formatUsd', () => {
  it.each([
    [197, '$197'],
    [997, '$997'],
    [2500, '$2,500'],
    [99, '$99'],
    [0, '$0'],
    [1_000_000, '$1,000,000'],
  ])('formats %d as %s', (amount, expected) => {
    expect(formatUsd(amount)).toBe(expected);
  });

  it('formats every plan price the way the site shows it', () => {
    expect(formatUsd(PRICING.perTransaction)).toBe('$197');
    expect(formatUsd(PRICING.annualStandard)).toBe('$997');
    expect(formatUsd(PRICING.annualUnlimited)).toBe('$2,500');
  });
});

describe('site and app URLs', () => {
  it('pins the production site origin used by the sitemap and robots files', () => {
    expect(SITE_URL).toBe('https://done-deal.co');
  });

  it('builds the login and signup links from the one APP_URL', () => {
    expect(APP_URL).toBe('https://app.done-deal.info');
    expect(APP_LOGIN_URL).toBe(`${APP_URL}/login`);
    expect(APP_SIGNUP_URL).toBe(`${APP_URL}/signup`);
  });

  it('has no trailing slash, so joined paths never contain a double slash', () => {
    expect(SITE_URL.endsWith('/')).toBe(false);
    expect(APP_URL.endsWith('/')).toBe(false);
  });
});
