import type { ReactNode } from 'react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';

interface LegalPageProps {
  title: string;
  updated: string;
  children: ReactNode;
}

/** Shared light-theme shell for /privacy and /terms, with the "DRAFT, pending legal review" banner. */
export default function LegalPage({ title, updated, children }: LegalPageProps) {
  return (
    <div className="theme-light min-h-screen">
      <Navbar />
      <main className="min-h-screen pt-20 bg-black">
        <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div
            role="note"
            className="mb-10 rounded-xl border border-yellow-500/40 bg-yellow-500/10 px-5 py-4 text-sm text-yellow-900"
          >
            <strong>DRAFT, pending legal review.</strong> This page is a working draft and may change.
            Questions? Email{' '}
            <a href="mailto:support@leadspot.ai" className="underline">
              support@leadspot.ai
            </a>
            .
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-2">{title}</h1>
          <p className="text-gray-500 text-sm mb-10">Last updated: {updated}</p>
          <div className="space-y-8 text-gray-300 leading-relaxed [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-[#2c2420] [&_h2]:mb-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-1 [&_a]:text-[#00BEFF] [&_a]:underline">
            {children}
          </div>
        </article>
      </main>
      <Footer />
    </div>
  );
}
