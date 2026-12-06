import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Toc from '@/components/docs/Toc';

// `theme-light` re-skins the dark Navbar/Footer the same way the home page does.
export default function DocsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="theme-light min-h-screen">
      <Navbar />
      <div className="mx-auto max-w-[1100px] px-4 pb-20 pt-28 sm:px-6 lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-12 lg:px-8">
        <aside><Toc /></aside>
        <main className="min-w-0 max-w-[720px]">{children}</main>
      </div>
      <Footer />
    </div>
  );
}
