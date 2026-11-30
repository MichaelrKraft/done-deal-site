import type { Metadata } from 'next';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Toc from '@/components/docs/Toc';
import Section from '@/components/docs/Section';
import { docSections } from '@/components/docs/content';

export const metadata: Metadata = {
  title: 'How Done Deal Works | Documentation',
  description:
    'Guide to Done Deal, the AI transaction coordination platform for real estate: setup, daily workflow, transactions, deadlines, integrations, and security.',
  alternates: { canonical: '/docs' },
  openGraph: {
    title: 'Done Deal Documentation',
    description: 'Everything you need to know about using Done Deal as your AI transaction coordinator.',
    type: 'article',
  },
};

export default function DocsPage() {
  const toc = docSections.map(({ id, title }) => ({ id, title }));
  return (
    <div className="theme-light min-h-screen">
      <Navbar />
      <main className="max-w-[1100px] mx-auto px-4 sm:px-6 pt-28 pb-20">
        <h1 className="text-4xl font-bold mb-2">How Done Deal Works</h1>
        <p className="text-gray-400 mb-10">Documentation for agents evaluating or using Done Deal.</p>
        <div className="md:grid md:grid-cols-[240px_minmax(0,720px)] md:gap-12">
          <Toc sections={toc} />
          <div>
            {docSections.map((s) => (
              <Section key={s.id} section={s} />
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
