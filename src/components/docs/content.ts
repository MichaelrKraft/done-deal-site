/**
 * Docs content. No-invention rule: every non-placeholder section is copied from existing site copy
 * (`source` names the file). Anything without authoritative copy is `placeholder: true`.
 * Pricing is deliberately not restated here (owner is still settling it); the section links to /#pricing.
 */
export interface DocSection {
  id: string;
  title: string;
  /** Paragraphs, verbatim or lightly expanded from `source`. */
  body: string[];
  /** File the copy came from; absent for placeholders. */
  source?: string;
  placeholder?: boolean;
  /** Optional link rendered under the body. */
  link?: { href: string; label: string };
}

export const SUPPORT_EMAIL = 'support@leadspot.ai';

export const docSections: DocSection[] = [
  {
    id: 'overview',
    title: 'Overview',
    source: 'src/components/sections/FAQ.tsx ("What is Done Deal?")',
    body: [
      'Done Deal is an AI-powered transaction coordination platform for real estate professionals. It automates task tracking, deadline management, document collection, and vendor communication so you can close more deals with less stress.',
    ],
  },
  {
    id: 'getting-started',
    title: 'Getting Started',
    source: 'src/components/sections/FAQ.tsx ("How long does it take to set up?")',
    body: [
      'Most agents are up and running within 24 hours. We provide a live onboarding session where we configure your transaction templates, vendor contacts, and notification preferences.',
    ],
    link: { href: '/contact', label: 'Contact us to get started' },
  },
  {
    id: 'daily-workflow',
    title: 'Your Daily Workflow',
    source: 'src/components/sections/HowItWorks.tsx and FAQ.tsx ("How does the AI transaction coordinator work?")',
    body: [
      'Our AI TC monitors your active transactions 24/7, automatically tracks deadlines, sends follow-up emails, schedules appointments, and flags compliance issues — all while keeping you in control with an approval-based workflow.',
      'The AI reviews and tracks all transaction milestones from contract to close, instantly updates clients and team members with key deadlines and document requests, and works in the background so you can focus on relationships, not admin.',
    ],
  },
  {
    id: 'transactions',
    title: 'Transactions',
    source: 'src/components/sections/FAQ.tsx ("What types of transactions…", "Can I manage multiple transactions…")',
    body: [
      'Done Deal supports buyer-side, seller-side, and dual-agency transactions. Whether it is a residential listing, a purchase, or a commercial deal, the system adapts to your workflow.',
      'Manage dozens of concurrent transactions from a single dashboard with real-time status updates and priority-based task sorting.',
    ],
  },
  {
    id: 'deadlines',
    title: 'Deadlines & Alerts',
    source: 'src/components/sections/FAQ.tsx ("What happens if something goes wrong or a deadline is missed?")',
    body: [
      'Done Deal sends escalating alerts before any deadline becomes critical — you will know days in advance, not hours. If a deadline is breached, the system flags it as high-risk and surfaces it at the top of your dashboard immediately.',
    ],
  },
  { id: 'documents', title: 'Documents & Forms', placeholder: true, body: [] },
  { id: 'vendors', title: 'Vendors', placeholder: true, body: [] },
  { id: 'parties', title: 'Parties & Communication', placeholder: true, body: [] },
  { id: 'compliance', title: 'Compliance', placeholder: true, body: [] },
  {
    id: 'integrations',
    title: 'Integrations',
    source: 'src/components/sections/FAQ.tsx ("What integrations are available?")',
    body: [
      'Done Deal integrates with popular real estate tools including DocuSign, Google Calendar, and email providers. New integrations are added based on user feedback.',
    ],
  },
  {
    id: 'security',
    title: 'Security & Privacy',
    source: 'src/components/sections/FAQ.tsx ("Is my data secure?")',
    body: [
      'We use bank-level encryption, secure cloud infrastructure, and strict access controls. Your client data and transaction documents are never shared or used for training.',
    ],
  },
  {
    id: 'pricing',
    title: 'Pricing',
    source: 'src/components/sections/Pricing.tsx (linked, not restated)',
    body: ['Current plans and prices are always shown on the pricing section of our home page.'],
    link: { href: '/#pricing', label: 'See current pricing' },
  },
  {
    id: 'support',
    title: 'Support',
    source: 'src/app/contact',
    body: [`Questions this page does not answer? Email ${SUPPORT_EMAIL} or use the contact form and we will get back to you.`],
    link: { href: '/contact', label: 'Contact us' },
  },
];
