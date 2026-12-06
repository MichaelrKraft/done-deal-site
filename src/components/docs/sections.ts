// Single source of truth for the docs table of contents. DocsContent is keyed by these ids,
// so adding an entry here without content (or the reverse) fails tsc.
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
  { id: 'support', title: 'Support' },
] as const;

export type DocSectionId = (typeof DOC_SECTIONS)[number]['id'];
