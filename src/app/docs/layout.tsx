import { ReactNode } from 'react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Toc from '@/components/docs/Toc';

/** /docs shell: light theme, sticky TOC sidebar (desktop) or collapsible TOC (mobile), prose column. */
export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="theme-light min-h-screen">
      <Navbar />
      <main className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20">
        <div className="md:grid md:grid-cols-[240px_minmax(0,1fr)] md:gap-12">
          <aside className="mb-8 md:mb-0">
            <Toc />
          </aside>
          <div className="max-w-[720px]">{children}</div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
