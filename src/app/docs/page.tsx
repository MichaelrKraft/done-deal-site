import type { ComponentType } from 'react';
import type { Metadata } from 'next';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Toc from '@/components/docs/Toc';
import Section from '@/components/docs/Section';
import Callout from '@/components/docs/Callout';
import { DOC_SECTIONS, type DocSectionId } from '@/components/docs/docSections';
import Overview from '@/components/docs/sections/Overview';
import GettingStarted from '@/components/docs/sections/GettingStarted';
import DailyWorkflow from '@/components/docs/sections/DailyWorkflow';
import Transactions from '@/components/docs/sections/Transactions';
import Deadlines from '@/components/docs/sections/Deadlines';
import Security from '@/components/docs/sections/Security';
import Pricing from '@/components/docs/sections/Pricing';
import Support from '@/components/docs/sections/Support';

export const metadata: Metadata = {
  title: 'How Done Deal Works | Documentation',
  description:
    'Complete guide to Done Deal — the AI transaction coordination platform for Colorado real estate. Setup, workflows, deadlines, documents, integrations, pricing, and security.',
  alternates: { canonical: '/docs' },
  openGraph: {
    title: 'Done Deal Documentation',
    description: 'Everything you need to know about using Done Deal as your AI transaction coordinator.',
    type: 'article',
  },
};

// Sections without sourced copy render the placeholder callout (Sprint B fills them in).
const CONTENT: Partial<Record<DocSectionId, ComponentType>> = {
  overview: Overview,
  'getting-started': GettingStarted,
  'daily-workflow': DailyWorkflow,
  transactions: Transactions,
  deadlines: Deadlines,
  security: Security,
  pricing: Pricing,
  support: Support,
};

export default function DocsPage() {
  return (
    <div className="theme-light min-h-screen">
      <Navbar />
      <main className="min-h-screen pt-20 bg-black">
        <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <header className="mb-12 max-w-[720px]">
            <span className="text-[#00BEFF] font-semibold uppercase tracking-wider">Documentation</span>
            <h1 className="text-4xl md:text-5xl font-bold mt-4">How Done Deal Works</h1>
          </header>
          <div className="md:flex md:gap-12">
            <Toc />
            <div className="min-w-0 max-w-[720px] flex-1 space-y-12">
              {DOC_SECTIONS.map(({ id, title }) => {
                const Body = CONTENT[id];
                return (
                  <Section key={id} id={id} title={title}>
                    {Body ? <Body /> : <Callout variant="placeholder" topic={title.toLowerCase()} />}
                  </Section>
                );
              })}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
