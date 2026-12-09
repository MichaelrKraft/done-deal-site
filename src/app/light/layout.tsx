import type { Metadata } from 'next';

// /light duplicates the home page; keep it out of search results.
export const metadata: Metadata = {
  robots: { index: false, follow: true },
};

export default function LightLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <style>{`
        body {
          background-color: #faf8f5 !important;
          color: #2c2420 !important;
        }
      `}</style>
      {children}
    </>
  );
}
