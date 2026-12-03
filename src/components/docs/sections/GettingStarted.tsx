// Source: src/components/sections/FAQ.tsx ("Is there a free trial?", "How long does it take to
// set up?"); signup URL from Hero.tsx / Pricing.tsx CTAs.
import { getFaq } from '@/lib/faqs';

/** Docs: signup, onboarding and the first 24 hours. */
export default function GettingStarted() {
  return (
    <>
      <h3>Start your free trial</h3>
      <p>{getFaq('Is there a free trial?').answer}</p>
      <p>
        <a href="https://app.done-deal.info/signup">Start your 14-day free trial</a>
      </p>
      <h3>Onboarding and your first 24 hours</h3>
      <p>{getFaq('How long does it take to set up?').answer}</p>
    </>
  );
}
