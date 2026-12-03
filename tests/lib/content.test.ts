import { describe, expect, it } from 'vitest';
import { faqs, getFaq } from '@/lib/faqs';
import { planIncludes, plans, sharedFeatures } from '@/lib/pricing';
import { CHECKLIST_ITEMS } from '@/lib/tc-checklist';

function expectCleanUniqueStrings(list: readonly string[]) {
  expect(list.length).toBeGreaterThan(0);
  for (const item of list) {
    expect(typeof item).toBe('string');
    expect(item.trim()).toBe(item);
    expect(item.length).toBeGreaterThan(0);
  }
  expect(new Set(list).size).toBe(list.length);
}

describe('faqs (d82c24d)', () => {
  it('has questions and answers that are non-empty, trimmed strings', () => {
    expectCleanUniqueStrings(faqs.map((f) => f.question));
    for (const { answer } of faqs) {
      expect(answer.trim()).toBe(answer);
      expect(answer.length).toBeGreaterThan(0);
    }
  });

  it('has no duplicate questions', () => {
    const questions = faqs.map((f) => f.question);
    expect(new Set(questions).size).toBe(questions.length);
  });

  it('phrases every question as a question', () => {
    for (const { question } of faqs) expect(question.endsWith('?'), question).toBe(true);
  });

  it('getFaq returns the exact entry, and throws for an unknown question', () => {
    expect(getFaq(faqs[0].question)).toBe(faqs[0]);
    expect(() => getFaq('Is this a reworded question?')).toThrow('FAQ not found: Is this a reworded question?');
  });
});

describe('pricing (d82c24d)', () => {
  it('has three plans with every field filled in', () => {
    const list = Object.values(plans);
    expect(list).toHaveLength(3);
    for (const plan of list) {
      for (const field of ['name', 'price', 'unit', 'detail'] as const) {
        expect(plan[field].trim(), `${plan.name}.${field}`).not.toBe('');
      }
      expect(plan.price).toMatch(/^\$\d{1,3}(,\d{3})*$/);
    }
    expect(new Set(list.map((p) => p.name)).size).toBe(3);
  });

  it('keeps the current prices', () => {
    expect(plans.perTransaction.price).toBe('$197');
    expect(plans.annualStandard.price).toBe('$997');
    expect(plans.annualUnlimited.price).toBe('$2,500');
  });

  it('has non-empty, unique feature and includes lists', () => {
    expectCleanUniqueStrings(sharedFeatures);
    expectCleanUniqueStrings(planIncludes);
  });
});

describe('tc-checklist (d82c24d)', () => {
  it('is a non-empty list of unique, trimmed items', () => {
    expectCleanUniqueStrings(CHECKLIST_ITEMS);
  });
});
