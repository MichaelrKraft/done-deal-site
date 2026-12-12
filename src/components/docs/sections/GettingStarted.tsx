// Source: src/components/sections/FAQ.tsx "How long does it take to set up?" (via docs/faq.ts),
// src/components/sections/Hero.tsx (signup/login URLs and "Start Free Trial" / "Sign In" labels).
import Link from 'next/link';
import Section, { FaqAnswer } from '@/components/docs/Section';
import { DOCS_FAQ } from '@/components/docs/faq';

/** Docs: signup and onboarding. */
export default function GettingStarted() {
  return (
    <Section id="getting-started" title="Getting Started">
      <FaqAnswer faq={DOCS_FAQ.setup} />
      <div className="flex flex-wrap items-center gap-4 pt-2">
        <Link
          href="https://app.done-deal.info/signup"
          className="cyan-button inline-block px-6 py-3 rounded-full font-semibold"
        >
          Start Free Trial
        </Link>
        <Link
          href="https://app.done-deal.info/login"
          className="font-medium text-white hover:text-[#00BEFF] transition-colors"
        >
          Sign In
        </Link>
      </div>
    </Section>
  );
}
