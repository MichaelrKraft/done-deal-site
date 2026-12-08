import type { Metadata } from 'next';
import { faqs } from '@/data/faqs';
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

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map((faq) => ({
    '@type': 'Question',
    name: faq.question,
    acceptedAnswer: { '@type': 'Answer', text: faq.answer },
  })),
};

/** /docs: single-page product documentation assembled from the section components. */
export default function DocsPage() {
  return (
    <>
      <script
        type="application/ld+json"
        // Escape "<" so copy can never close the script tag early.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, '\\u003c') }}
      />
      <header className="pb-4">
        <h1 className="text-4xl md:text-5xl font-bold">Done Deal Documentation</h1>
        <p className="text-gray-400 mt-4">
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
