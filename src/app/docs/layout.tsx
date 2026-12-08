import type { ReactNode } from 'react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Toc from '@/components/docs/Toc';

/** Two-column docs layout: sticky TOC sidebar (desktop) / collapsible TOC (mobile) beside the content column. */
export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="theme-light min-h-screen">
      <Navbar />
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20 md:grid md:grid-cols-[240px_minmax(0,1fr)] md:gap-12">
        <aside>
          <Toc />
        </aside>
        <main className="min-w-0 max-w-[720px]">{children}</main>
      </div>
      <Footer />
    </div>
  );
}
