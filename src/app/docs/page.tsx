import type { Metadata } from 'next';
import Toc from '@/components/docs/Toc';
import Section from '@/components/docs/Section';
import Overview from '@/components/docs/sections/Overview';
import GettingStarted from '@/components/docs/sections/GettingStarted';
import DailyWorkflow from '@/components/docs/sections/DailyWorkflow';
import Transactions from '@/components/docs/sections/Transactions';
import Deadlines from '@/components/docs/sections/Deadlines';
import Documents from '@/components/docs/sections/Documents';
import Vendors from '@/components/docs/sections/Vendors';
import Parties from '@/components/docs/sections/Parties';
import Compliance from '@/components/docs/sections/Compliance';
import Integrations from '@/components/docs/sections/Integrations';
import Security from '@/components/docs/sections/Security';
import Pricing from '@/components/docs/sections/Pricing';
import Support from '@/components/docs/sections/Support';

export const metadata: Metadata = {
  title: 'How Done Deal Works | Documentation',
  description:
    'Complete guide to Done Deal — the AI transaction coordination platform for Colorado real estate. Setup, workflows, deadlines, documents, integrations, pricing, and security.',
  openGraph: {
    title: 'Done Deal Documentation',
    description: 'Everything you need to know about using Done Deal as your AI transaction coordinator.',
    type: 'article',
  },
};

// Table-of-contents order. The id is the anchor (/docs#deadlines).
const SECTIONS = [
  { id: 'overview', label: 'Overview', Body: Overview },
  { id: 'getting-started', label: 'Getting Started', Body: GettingStarted },
  { id: 'daily-workflow', label: 'Your Daily Workflow', Body: DailyWorkflow },
  { id: 'transactions', label: 'Transactions', Body: Transactions },
  { id: 'deadlines', label: 'Deadlines & Calendar', Body: Deadlines },
  { id: 'documents', label: 'Documents & Forms', Body: Documents },
  { id: 'vendors', label: 'Vendors', Body: Vendors },
  { id: 'parties', label: 'Parties & Communication', Body: Parties },
  { id: 'compliance', label: 'Compliance', Body: Compliance },
  { id: 'integrations', label: 'Integrations', Body: Integrations },
  { id: 'security', label: 'Security & Privacy', Body: Security },
  { id: 'pricing', label: 'Pricing', Body: Pricing },
  { id: 'support', label: 'Support & FAQ', Body: Support },
];

const tocItems = SECTIONS.map(({ id, label }) => ({ id, label }));

/** /docs: one long documentation page with a sticky, scroll-spied table of contents. */
export default function DocsPage() {
  return (
    <div className="mx-auto max-w-[1100px] px-4 pb-20 sm:px-6 lg:px-8">
      <header className="mb-10 max-w-[720px] md:ml-[272px]">
        <p className="text-sm font-semibold uppercase tracking-wider text-[#00BEFF]">Documentation</p>
        <h1 className="mt-3 text-4xl font-bold text-white md:text-5xl">How Done Deal Works</h1>
        <p className="mt-4 text-lg text-gray-400">
          Everything you need to know about using Done Deal as your AI transaction coordinator.
        </p>
      </header>
      <div className="grid gap-8 md:grid-cols-[240px_minmax(0,1fr)] md:gap-8">
        <Toc items={tocItems} />
        <div className="max-w-[720px]">
          {SECTIONS.map(({ id, label, Body }) => (
            <Section key={id} id={id} title={label}>
              <Body />
            </Section>
          ))}
        </div>
      </div>
    </div>
  );
}
