import type { ReactNode } from 'react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Toc from '@/components/docs/Toc';

/** Two-column docs shell: sticky TOC sidebar on desktop, collapsible <details> TOC on mobile. */
export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="theme-light min-h-screen">
      <Navbar />
      <div className="mx-auto max-w-[1100px] px-4 pt-28 pb-20 sm:px-6 md:grid md:grid-cols-[220px_minmax(0,1fr)] md:gap-12">
        <aside className="hidden md:block">
          <div className="sticky top-28 max-h-[calc(100vh-8rem)] overflow-y-auto">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#00BEFF]">On this page</p>
            <Toc />
          </div>
        </aside>
        <div className="min-w-0">
          <details className="mb-10 rounded-xl border border-[#e8e2d9] bg-white/60 px-4 py-3 md:hidden">
            <summary className="cursor-pointer text-sm font-semibold text-[#2c2420]">On this page</summary>
            <div className="mt-3">
              <Toc />
            </div>
          </details>
          <main className="max-w-[720px]">{children}</main>
        </div>
      </div>
      <Footer />
    </div>
  );
}
