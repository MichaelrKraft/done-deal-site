import type { Metadata } from 'next';

// /light is an older copy of the homepage; keep it out of search results.
export const metadata: Metadata = { robots: { index: false } };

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
