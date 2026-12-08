// Copy source: src/data/faqs.ts ("Is there a free trial?", "How long does it take to set up?"),
// src/components/sections/Pricing.tsx (trial footnote), signup/login URLs from src/components/layout/Navbar.tsx.
import Section from '@/components/docs/Section';
import Callout from '@/components/docs/Callout';
import { faqAnswer } from '@/data/faqs';

const linkClass = 'text-[#00BEFF] font-semibold hover:underline';

/** Docs section 2: signup, onboarding, first 24 hours. */
export default function GettingStarted() {
  return (
    <Section id="getting-started">
      <ol className="space-y-6">
        <li>
          <p className="font-semibold text-white">1. Start your free trial</p>
          <p>
            {faqAnswer('Is there a free trial?')}{' '}
            <a href="https://app.done-deal.info/signup" className={linkClass}>
              Start your free trial
            </a>
            .
          </p>
        </li>
        <li>
          <p className="font-semibold text-white">2. Live onboarding</p>
          <p>{faqAnswer('How long does it take to set up?')}</p>
        </li>
        <li>
          <p className="font-semibold text-white">3. Sign in any time</p>
          <p>
            Your dashboard lives at{' '}
            <a href="https://app.done-deal.info/login" className={linkClass}>
              app.done-deal.info
            </a>
            .
          </p>
        </li>
      </ol>
      <Callout variant="note">14-day free trial. No credit card required.</Callout>
    </Section>
  );
}
