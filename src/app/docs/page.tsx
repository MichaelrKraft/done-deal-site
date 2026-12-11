import type { Metadata } from 'next';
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

/** /docs: single-page product documentation, sections in TOC order (see components/docs/tocItems.ts). */
export default function DocsPage() {
  return (
    <>
      <header className="mb-12">
        <span className="text-sm font-semibold uppercase tracking-wider text-[#00BEFF]">Documentation</span>
        <h1 className="mt-3 text-4xl font-bold text-[#2c2420] md:text-5xl">How Done Deal Works</h1>
        <p className="mt-4 text-lg text-[#5a4e44]">
          Everything you need to know about using Done Deal as your AI transaction coordinator.
        </p>
      </header>
      <Overview />
      <GettingStarted />
      <DailyWorkflow />
      <Transactions />
      <Deadlines />
      <Documents />
      <Vendors />
      <Parties />
      <Compliance />
      <Integrations />
      <Security />
      <Pricing />
      <Support />
    </>
  );
}
