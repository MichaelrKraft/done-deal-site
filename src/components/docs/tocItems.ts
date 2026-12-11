/** Table-of-contents order for /docs. Each id must match a <Section id> in src/app/docs/page.tsx. */
export const TOC_ITEMS = [
  { id: 'overview', label: 'Overview' },
  { id: 'getting-started', label: 'Getting Started' },
  { id: 'daily-workflow', label: 'Your Daily Workflow' },
  { id: 'transactions', label: 'Transactions' },
  { id: 'deadlines', label: 'Deadlines & Calendar' },
  { id: 'documents', label: 'Documents & Forms' },
  { id: 'vendors', label: 'Vendors' },
  { id: 'parties', label: 'Parties & Communication' },
  { id: 'compliance', label: 'Compliance' },
  { id: 'integrations', label: 'Integrations' },
  { id: 'security', label: 'Security & Privacy' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'support', label: 'Support & FAQ' },
] as const;

export type DocSectionId = (typeof TOC_ITEMS)[number]['id'];

/** Public support address (the default CONTACT_TO_EMAIL and the address named in the docs spec). */
export const SUPPORT_EMAIL = 'support@leadspot.ai';
