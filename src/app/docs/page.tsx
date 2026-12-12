import type { Metadata } from 'next';
import Link from 'next/link';
import Section from '@/components/docs/Section';
import Callout from '@/components/docs/Callout';
import { DOCS_FAQ } from '@/components/docs/faq';
import Overview from '@/components/docs/sections/Overview';
import GettingStarted from '@/components/docs/sections/GettingStarted';
import DailyWorkflow from '@/components/docs/sections/DailyWorkflow';
import Transactions from '@/components/docs/sections/Transactions';
import Deadlines from '@/components/docs/sections/Deadlines';
import Security from '@/components/docs/sections/Security';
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

// FAQPage rich-result data: only the verbatim FAQ.tsx entries that are visible on this page.
const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: Object.values(DOCS_FAQ).map(({ question, answer }) => ({
    '@type': 'Question',
    name: question,
    acceptedAnswer: { '@type': 'Answer', text: answer },
  })),
};

// Sprint B sections: no owner-approved public copy yet, so they ship as placeholders.
const placeholders = [
  { id: 'documents', title: 'Documents & Forms', topic: 'documents and forms' },
  { id: 'vendors', title: 'Vendors', topic: 'vendors' },
  { id: 'parties', title: 'Parties & Communication', topic: 'parties and communication' },
  { id: 'compliance', title: 'Compliance', topic: 'compliance' },
  { id: 'integrations', title: 'Integrations', topic: 'integrations' },
];

/** /docs: single-page product documentation assembled from the section components. */
export default function DocsPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, '\\u003c') }}
      />
      <header className="pb-6 border-b border-white/10">
        <span className="text-[#00BEFF] font-semibold uppercase tracking-wider text-sm">Documentation</span>
        <h1 className="text-4xl md:text-5xl font-bold mt-3 mb-4">How Done Deal Works</h1>
        <p className="text-lg text-gray-300">
          Everything you need to know about using Done Deal as your AI transaction coordinator.
        </p>
      </header>
      <Overview />
      <GettingStarted />
      <DailyWorkflow />
      <Transactions />
      <Deadlines />
      {placeholders.map(({ id, title, topic }) => (
        <Section key={id} id={id} title={title}>
          <Callout variant="placeholder" topic={topic} />
        </Section>
      ))}
      <Security />
      {/* Pricing is an owner decision and has changed often: link to the live pricing section, state no terms here. */}
      <Section id="pricing" title="Pricing">
        <Callout variant="placeholder" topic="pricing">
          <p>
            See current plans in the{' '}
            <Link href="/#pricing" className="underline font-medium">
              pricing section on the home page
            </Link>
            .
          </p>
        </Callout>
      </Section>
      <Support />
    </>
  );
}
