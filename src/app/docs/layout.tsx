import type { ReactNode } from 'react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Toc from '@/components/docs/Toc';

export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="theme-light min-h-screen">
      <Navbar />
      <div className="mx-auto grid max-w-[1100px] grid-cols-1 gap-10 px-4 pb-20 pt-28 sm:px-6 md:grid-cols-[240px_minmax(0,1fr)] lg:px-8">
        <aside>
          <Toc />
        </aside>
        <main className="min-w-0 max-w-[720px]">{children}</main>
      </div>
      <Footer />
    </div>
  );
}
