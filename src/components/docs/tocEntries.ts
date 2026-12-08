/** Table of contents for /docs, in page order. Section ids double as URL anchors (/docs#deadlines). */
export const docsToc = [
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

export type DocsSectionId = (typeof docsToc)[number]['id'];
