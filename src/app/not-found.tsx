import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';

/** 404 page: says what happened and offers the three most useful next stops. */
export default function NotFound() {
  return (
    <div className="theme-light min-h-screen">
      <Navbar />
      <main className="min-h-screen pt-20 bg-black flex items-center">
        <div className="max-w-2xl mx-auto px-4 py-24 text-center">
          <p className="text-[#00BEFF] font-semibold uppercase tracking-wider">404</p>
          <h1 className="text-4xl md:text-5xl font-bold mt-4">We couldn&apos;t find that page</h1>
          <p className="text-gray-400 mt-4">The link may be out of date, or the page may have moved.</p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link href="/" className="cyan-button px-8 py-3 rounded-full font-semibold">
              Back to the home page
            </Link>
            <Link href="/docs" className="px-8 py-3 rounded-full font-semibold border border-white/20 hover:border-[#00BEFF] transition-colors">
              Read the docs
            </Link>
            <Link href="/contact" className="px-8 py-3 rounded-full font-semibold border border-white/20 hover:border-[#00BEFF] transition-colors">
              Contact us
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
