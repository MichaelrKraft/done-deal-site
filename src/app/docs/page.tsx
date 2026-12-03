import type { Metadata } from 'next';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Section from '@/components/docs/Section';
import Toc from '@/components/docs/Toc';
import { docSections } from '@/components/docs/sections';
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

// Same `faqs` array the Support & FAQ section renders, so the structured data matches visible text.
const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map((faq) => ({
    '@type': 'Question',
    name: faq.question,
    acceptedAnswer: { '@type': 'Answer', text: faq.answer },
  })),
};

/** /docs: single-page product documentation with a sticky, scroll-spy table of contents. */
export default function DocsPage() {
  const tocItems = docSections.map(({ id, label }) => ({ id, label }));

  return (
    <div className="theme-light min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-[1100px] px-4 pt-28 pb-20 sm:px-6 lg:px-8">
        <header className="mb-10 max-w-[720px] md:ml-[288px]">
          <p className="text-sm font-semibold uppercase tracking-wider text-[#007399]">Documentation</p>
          <h1 className="mt-2 text-4xl font-bold text-[#2c2420] md:text-5xl">How Done Deal Works</h1>
          <p className="mt-4 text-lg text-[#5a4e44]">
            Everything you need to know about using Done Deal as your AI transaction coordinator.
          </p>
        </header>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-[240px_minmax(0,1fr)] md:gap-12">
          <Toc items={tocItems} />
          <div className="max-w-[720px]">
            {docSections.map(({ id, label, Content }) => (
              <Section key={id} id={id} title={label}>
                <Content />
              </Section>
            ))}
          </div>
        </div>
      </main>
      <Footer />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, '\\u003c') }}
      />
    </div>
  );
}
