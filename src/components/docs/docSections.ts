// Table of contents for /docs, shared by the page and the TOC so the two can never drift.

export const DOC_SECTIONS = [
  { id: 'overview', title: 'Overview' },
  { id: 'getting-started', title: 'Getting Started' },
  { id: 'daily-workflow', title: 'Your Daily Workflow' },
  { id: 'transactions', title: 'Transactions' },
  { id: 'deadlines', title: 'Deadlines & Calendar' },
  { id: 'documents', title: 'Documents & Forms' },
  { id: 'vendors', title: 'Vendors' },
  { id: 'parties', title: 'Parties & Communication' },
  { id: 'compliance', title: 'Compliance' },
  { id: 'integrations', title: 'Integrations' },
  { id: 'security', title: 'Security & Privacy' },
  { id: 'pricing', title: 'Pricing' },
  { id: 'support', title: 'Support & FAQ' },
] as const;

export type DocSectionId = (typeof DOC_SECTIONS)[number]['id'];

export interface SectionPosition {
  id: string;
  top: number;
}

/**
 * Scroll-spy: the active section is the last one whose top edge has scrolled past `offset` px
 * from the viewport top. Before the first section is reached, the first section is active.
 * Returns null only for an empty list.
 */
export function pickActiveSection(positions: SectionPosition[], offset: number): string | null {
  let active: string | null = positions[0]?.id ?? null;
  for (const p of positions) {
    if (p.top <= offset) active = p.id;
  }
  return active;
}
