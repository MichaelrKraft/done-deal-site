import type { Metadata } from 'next';

// page.tsx is a client component, so its metadata has to live in this layout.
export const metadata: Metadata = {
  title: 'Book a Free Demo | Done Deal',
  description: 'Talk to the Done Deal team about AI transaction coordination for your real estate business. Book a free demo.',
  alternates: { canonical: '/contact' },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
