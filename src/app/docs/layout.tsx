import { ReactNode } from 'react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';

/** Docs shell: the same light theme, navbar and footer as the homepage. */
export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="theme-light min-h-screen">
      <Navbar />
      <main className="pt-28 md:pt-32">{children}</main>
      <Footer />
    </div>
  );
}
