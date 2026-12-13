import type { Metadata } from 'next';
import type { ComponentType } from 'react';
import Section from '@/components/docs/Section';
import Callout from '@/components/docs/Callout';
import Overview from '@/components/docs/sections/Overview';
import GettingStarted from '@/components/docs/sections/GettingStarted';
import DailyWorkflow from '@/components/docs/sections/DailyWorkflow';
import Transactions from '@/components/docs/sections/Transactions';
import Deadlines from '@/components/docs/sections/Deadlines';
import Documents from '@/components/docs/sections/Documents';
import Integrations from '@/components/docs/sections/Integrations';
import Security from '@/components/docs/sections/Security';
import Pricing from '@/components/docs/sections/Pricing';
import Support from '@/components/docs/sections/Support';
import { DOCS_SECTIONS } from '@/lib/docs-sections';
import { faqs } from '@/lib/faqs';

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

// Section bodies by id. Placeholder sections (see DOCS_SECTIONS) have no entry here.
const BODIES: Record<string, ComponentType> = {
  overview: Overview,
  'getting-started': GettingStarted,
  'daily-workflow': DailyWorkflow,
  transactions: Transactions,
  deadlines: Deadlines,
  documents: Documents,
  integrations: Integrations,
  security: Security,
  pricing: Pricing,
  support: Support,
};

// schema.org/FAQPage for rich results. "<" is escaped so FAQ text can never close the script tag.
const faqJsonLd = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map((f) => ({
    '@type': 'Question',
    name: f.question,
    acceptedAnswer: { '@type': 'Answer', text: f.answer },
  })),
}).replace(/</g, '\\u003c');

export default function DocsPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: faqJsonLd }} />
      <header className="mb-12">
        <h1 className="text-4xl font-bold text-[#2c2420] md:text-5xl">How Done Deal Works</h1>
        <p className="mt-4 text-lg text-[#5a4e44]">
          Everything you need to know about using Done Deal as your AI transaction coordinator.
        </p>
      </header>

      {DOCS_SECTIONS.map((s) => {
        const Body = BODIES[s.id];
        if (!s.placeholder && !Body) throw new Error(`docs: no body component for section "${s.id}"`);
        return (
          <Section key={s.id} id={s.id} title={s.title}>
            {Body ? (
              <Body />
            ) : (
              <>
                {s.summary && <p>{s.summary}</p>}
                <Callout variant="placeholder" topic={s.title.toLowerCase()} />
              </>
            )}
          </Section>
        );
      })}
    </>
  );
}
