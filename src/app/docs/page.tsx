import type { Metadata } from 'next';
import DocsContent from '@/components/docs/DocsContent';

export const metadata: Metadata = {
  title: 'How Done Deal Works | Documentation',
  description:
    'Complete guide to Done Deal, the AI transaction coordination platform for real estate. Setup, workflows, deadlines, documents, integrations, pricing, and security.',
  openGraph: {
    title: 'Done Deal Documentation',
    description: 'Everything you need to know about using Done Deal as your AI transaction coordinator.',
    type: 'article',
  },
};

export default function DocsPage() {
  return (
    <article className="space-y-12">
      <header>
        <h1 className="text-4xl font-bold text-[#2c2420] md:text-5xl">Done Deal Documentation</h1>
        <p className="mt-4 text-lg text-[#5a4e44]">How the AI transaction coordinator works, from setup to close.</p>
      </header>
      <DocsContent />
    </article>
  );
}
