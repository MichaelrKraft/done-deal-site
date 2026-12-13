// Table of contents for /docs. Order here is the page order and the sidebar order.
// `summary` is only for placeholder sections: one line of existing site copy (source noted per entry),
// shown above the "coming soon" callout. No other claims are made for those sections.

export type DocsSection = {
  id: string;
  title: string;
  placeholder?: boolean;
  summary?: string;
};

export const DOCS_SECTIONS: DocsSection[] = [
  { id: 'overview', title: 'Overview' },
  { id: 'getting-started', title: 'Getting Started' },
  { id: 'daily-workflow', title: 'Your Daily Workflow' },
  { id: 'transactions', title: 'Transactions' },
  { id: 'deadlines', title: 'Deadlines & Calendar' },
  { id: 'documents', title: 'Documents & Forms' },
  {
    id: 'vendors',
    title: 'Vendors',
    placeholder: true,
    // Source: src/components/sections/FeatureCards.tsx "AI-Powered Scheduling"
    summary: 'AI schedules inspections, appraisals, and vendor appointments automatically — no back-and-forth emails required.',
  },
  {
    id: 'parties',
    title: 'Parties & Communication',
    placeholder: true,
    // Source: src/components/sections/FeatureCards.tsx "Automated Follow-Up & Reminders"
    summary: 'Keep deals moving forward with 24/7 smart follow-ups for agents, buyers, and lenders.',
  },
  {
    id: 'compliance',
    title: 'Compliance',
    placeholder: true,
    // Source: src/components/sections/FeatureCards.tsx "Automated Compliance Monitoring"
    summary: 'Compliance checks flag missing documents and regulatory issues automatically — before they become problems.',
  },
  { id: 'integrations', title: 'Integrations' },
  { id: 'security', title: 'Security & Privacy' },
  { id: 'pricing', title: 'Pricing' },
  { id: 'support', title: 'Support & FAQ' },
];
