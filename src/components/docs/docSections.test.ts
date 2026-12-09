import { describe, expect, it } from 'vitest';
import { DOC_SECTIONS, pickActiveSection } from '@/components/docs/docSections';

describe('DOC_SECTIONS', () => {
  it('Task 7: 13 sections with unique ids', () => {
    expect(DOC_SECTIONS).toHaveLength(13);
    expect(new Set(DOC_SECTIONS.map((s) => s.id)).size).toBe(13);
  });
});

describe('pickActiveSection', () => {
  const positions = [
    { id: 'a', top: -400 },
    { id: 'b', top: 50 },
    { id: 'c', top: 600 },
  ];

  it('Task 7: returns the last section whose top is at or above the offset', () => {
    expect(pickActiveSection(positions, 100)).toBe('b');
    expect(pickActiveSection(positions, 50)).toBe('b');
    expect(pickActiveSection(positions, 49)).toBe('a');
    expect(pickActiveSection(positions, 1000)).toBe('c');
  });

  it('Task 7: returns the first section when none has reached the offset', () => {
    expect(pickActiveSection([{ id: 'a', top: 300 }, { id: 'b', top: 900 }], 100)).toBe('a');
  });

  it('Task 7: returns null for an empty list', () => {
    expect(pickActiveSection([], 100)).toBeNull();
  });
});
